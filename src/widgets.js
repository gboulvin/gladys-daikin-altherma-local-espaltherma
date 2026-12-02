// -----------------------------------------------------------------------------
// Dashboard widgets (SDK v0.14+, Gladys 5.1+), declared in the manifest
// `widgets` field and registered by index.js. Each entry exposes
// `get(gladys, { settings, language, units, config })` and, optionally,
// `action(gladys, { actionKey, params, settings, config })`.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { describeLink, heatPump } from './devices/heatPump.js';
import { METRIC } from './altherma.js';

const logger = createLogger({ name: 'widgets' });

export const HEAT_PUMP_WIDGET = 'heat_pump_status';
const ACTIONS = { CHECK: 'check_connection' };

const text = (en, fr, de, es) => ({ en, fr, de, es });

const BOARD = {
  online: { value: text('Online', 'En ligne', 'Online', 'En línea'), color: WIDGET_COLORS.SUCCESS },
  offline: {
    value: text('Offline', 'Hors ligne', 'Offline', 'Sin conexión'),
    color: WIDGET_COLORS.DANGER,
  },
  unknown: {
    value: text('Unknown', 'Inconnu', 'Unbekannt', 'Desconocido'),
    color: WIDGET_COLORS.NEUTRAL,
  },
};

function boardStatus(link) {
  if (link.boardOnline === true) {
    return BOARD.online;
  }
  return link.boardOnline === false ? BOARD.offline : BOARD.unknown;
}

// A live tile references a feature by its external_id, read from the discovery
// payload itself so the widget and the device never disagree.
function featureExternalId(gladys, config, key) {
  const device = heatPump.buildDevice(gladys, config);
  return device.features.find((feature) => feature.external_id.endsWith(key)).external_id;
}

export const WIDGETS = {
  [HEAT_PUMP_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${HEAT_PUMP_WIDGET}`);
      const link = describeLink(config);
      return {
        // The tiles are live; the rows below are refreshed by the TTL.
        ttl_seconds: 60,
        components: [
          {
            type: 'value',
            label: text('Outdoor', 'Extérieur', 'Außen', 'Exterior'),
            icon: 'thermometer',
            device_feature: featureExternalId(gladys, config, METRIC.OUTDOOR_TEMPERATURE),
          },
          {
            type: 'value',
            label: text('Leaving water', 'Départ d’eau', 'Vorlauf', 'Impulsión'),
            icon: 'droplet',
            device_feature: featureExternalId(gladys, config, METRIC.LEAVING_WATER_TEMPERATURE),
          },
          {
            type: 'value',
            label: text('Hot water', 'Eau chaude', 'Warmwasser', 'Agua caliente'),
            icon: 'thermometer',
            device_feature: featureExternalId(gladys, config, METRIC.DHW_TEMPERATURE),
          },
          {
            type: 'status',
            items: [
              {
                label: text('MQTT broker', 'Broker MQTT', 'MQTT-Broker', 'Broker MQTT'),
                icon: 'server',
                value: link.brokerConnected
                  ? text('Connected', 'Connecté', 'Verbunden', 'Conectado')
                  : text('Disconnected', 'Déconnecté', 'Getrennt', 'Desconectado'),
                color: link.brokerConnected ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.DANGER,
              },
              {
                label: text('ESP32 board', 'Carte ESP32', 'ESP32-Platine', 'Placa ESP32'),
                icon: 'cpu',
                ...boardStatus(link),
              },
            ],
          },
          {
            type: 'button',
            label: text(
              'Check connection',
              'Vérifier la connexion',
              'Verbindung prüfen',
              'Comprobar conexión',
            ),
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.CHECK },
          },
        ],
      };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${HEAT_PUMP_WIDGET}.${actionKey}`);
      if (actionKey !== ACTIONS.CHECK) {
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      return describeLinkMessage(describeLink(config));
    },
  },
};

/** Human message about the link, in the four languages. */
export function describeLinkMessage(link) {
  if (!link.configured) {
    return text(
      'No MQTT broker configured.',
      'Aucun broker MQTT configuré.',
      'Kein MQTT-Broker konfiguriert.',
      'Ningún broker MQTT configurado.',
    );
  }
  if (!link.brokerConnected) {
    return text(
      'The MQTT broker is unreachable.',
      'Le broker MQTT est injoignable.',
      'Der MQTT-Broker ist nicht erreichbar.',
      'No se puede acceder al broker MQTT.',
    );
  }
  if (link.dataAgeSeconds < 0) {
    return text(
      'Broker connected, no data received yet.',
      'Broker connecté, aucune donnée reçue pour le moment.',
      'Broker verbunden, noch keine Daten empfangen.',
      'Broker conectado, aún no se han recibido datos.',
    );
  }
  return text(
    `Broker connected, last data ${link.dataAgeSeconds} s ago.`,
    `Broker connecté, dernières données il y a ${link.dataAgeSeconds} s.`,
    `Broker verbunden, letzte Daten vor ${link.dataAgeSeconds} s.`,
    `Broker conectado, últimos datos hace ${link.dataAgeSeconds} s.`,
  );
}

/**
 * Freshness nudge: ask the core to re-pull every widget now instead of waiting
 * for the content TTL.
 */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
