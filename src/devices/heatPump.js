// -----------------------------------------------------------------------------
// Device type: DAIKIN ALTHERMA HEAT PUMP, read through ESPAltherma.
//
// The ESP32 pushes its readings to an MQTT broker, so the device is not polled:
// startPush() subscribes to the broker and every message becomes states
// (`publishStates`) and, on a transition, scene events (`publishSceneEvent`).
// -----------------------------------------------------------------------------

import { randomBytes } from 'node:crypto';
import { createLogger } from '@gladysassistant/integration-sdk';
import { METRICS, METRIC, parseAttributes, parseAvailability } from '../altherma.js';
import { createMqttClient } from '../mqtt.js';

const DEVICE_TYPE = 'heat-pump';
const logger = createLogger({ name: DEVICE_TYPE });

// The id of THE heat pump: an ESPAltherma board gives no serial number and the
// integration follows a single board, so the id is fixed. It is forever.
const PLATFORM_DEVICE_ID = 'altherma';

export const DEFROST_STARTED_TRIGGER = 'defrost_started';
export const CONNECTION_CHANGED_TRIGGER = 'connection_changed';

// What the integration knows right now, read by the scene action and the widget.
export const runtime = {
  brokerConnected: false,
  boardOnline: null, // true / false from the board's last will, null until known
  lastDataAt: null, // ms timestamp of the last ATTR message
  values: {},
};

export function resetRuntime() {
  runtime.brokerConnected = false;
  runtime.boardOnline = null;
  runtime.lastDataAt = null;
  runtime.values = {};
}

/** Snapshot of the link, for the status surfaces (action, scene action, widget). */
export function describeLink(config, now = Date.now()) {
  return {
    configured: Boolean(config.mqtt_host),
    brokerConnected: runtime.brokerConnected,
    boardOnline: runtime.boardOnline,
    dataAgeSeconds:
      runtime.lastDataAt === null ? -1 : Math.round((now - runtime.lastDataAt) / 1000),
  };
}

const featureKey = (key) => key;

export function topics(config) {
  return { attributes: `${config.topic_prefix}/ATTR`, availability: `${config.topic_prefix}/LWT` };
}

async function fire(gladys, key, data) {
  try {
    await gladys.publishSceneEvent(key, data);
  } catch (err) {
    logger.error(`Scene event ${key} failed`, err);
  }
}

/**
 * Handle one MQTT message of the board.
 */
export async function handleMessage(gladys, config, topic, payload) {
  const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
  const { attributes, availability } = topics(config);

  if (topic === attributes) {
    const values = parseAttributes(payload);
    const states = Object.entries(values).map(([key, state]) => ({
      device_feature_external_id: ids.feature(featureKey(key)),
      state,
    }));
    runtime.lastDataAt = Date.now();
    if (states.length === 0) {
      logger.warn('Message received but no known value in it (check the labels in ESPAltherma)');
      return;
    }
    const wasDefrosting = runtime.values[METRIC.DEFROST];
    runtime.values = { ...runtime.values, ...values };
    await gladys.publishStates(states);
    if (wasDefrosting === 0 && values[METRIC.DEFROST] === 1) {
      await fire(gladys, DEFROST_STARTED_TRIGGER, {
        device: ids.device,
        outdoor_temperature: runtime.values[METRIC.OUTDOOR_TEMPERATURE] ?? null,
      });
    }
  } else if (topic === availability) {
    const online = parseAvailability(payload);
    const changed = runtime.boardOnline !== online;
    runtime.boardOnline = online;
    if (changed) {
      await fire(gladys, CONNECTION_CHANGED_TRIGGER, {
        device: ids.device,
        status: online ? 'online' : 'offline',
      });
    }
  }
}

export const heatPump = {
  key: DEVICE_TYPE,
  sceneTriggers: [DEFROST_STARTED_TRIGGER, CONNECTION_CHANGED_TRIGGER],

  deviceExternalId(gladys) {
    return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).device;
  },

  buildDevice(gladys) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    return {
      name: 'Daikin Altherma',
      external_id: ids.device,
      // Pushed by the board: no polling.
      should_poll: false,
      features: METRICS.map((metric) => ({
        name: metric.name,
        external_id: ids.feature(featureKey(metric.key)),
        category: metric.category,
        type: metric.type,
        ...(metric.unit ? { unit: metric.unit } : {}),
        min: metric.min,
        max: metric.max,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      })),
    };
  },

  /**
   * Subscribe to the broker. Returns the cleanup function.
   */
  startPush(gladys, config, { connectSocket } = {}) {
    resetRuntime();
    if (!config.mqtt_host) {
      logger.warn('No MQTT broker configured yet');
      gladys
        .setConnectionStatus(false, {
          en: 'Set the MQTT broker address in the configuration.',
          fr: "Renseignez l'adresse du broker MQTT dans la configuration.",
          de: 'Geben Sie die Adresse des MQTT-Brokers in der Konfiguration an.',
          es: 'Indique la dirección del broker MQTT en la configuración.',
        })
        .catch(() => {});
      return () => {};
    }
    const { attributes, availability } = topics(config);
    const client = createMqttClient({
      host: config.mqtt_host,
      port: config.mqtt_port,
      username: config.mqtt_username,
      password: config.mqtt_password,
      clientId: `gladys-altherma-${randomBytes(4).toString('hex')}`,
      topics: [attributes, availability],
      ...(connectSocket ? { connectSocket } : {}),
      onStatus(connected, reason) {
        runtime.brokerConnected = connected;
        logger.info(connected ? 'MQTT broker connected' : `MQTT broker unavailable: ${reason}`);
        gladys
          .setConnectionStatus(
            connected,
            connected
              ? undefined
              : {
                  en: 'The MQTT broker is unreachable, check the address and credentials.',
                  fr: "Le broker MQTT est injoignable, vérifiez l'adresse et les identifiants.",
                  de: 'Der MQTT-Broker ist nicht erreichbar, prüfen Sie Adresse und Zugangsdaten.',
                  es: 'No se puede acceder al broker MQTT, compruebe la dirección y las credenciales.',
                },
          )
          .catch(() => {});
      },
      onMessage(topic, payload) {
        handleMessage(gladys, config, topic, payload).catch((err) =>
          logger.error('Message handling failed', err),
        );
      },
    });
    return () => client.stop();
  },
};
