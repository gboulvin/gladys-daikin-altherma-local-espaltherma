// -----------------------------------------------------------------------------
// ESPAltherma payloads.
//
// ESPAltherma publishes, under its MQTT topic prefix (default `espaltherma`):
//   - `<prefix>/ATTR`: one JSON object, {"<label>": value, ...}, where the
//     labels are those of the registers the user picked in ESPAltherma's
//     `Def.h` (e.g. "Outdoor air temp.", "Leaving water temp. before BUH");
//   - `<prefix>/LWT`: "Online" / "Offline", the MQTT last will of the board.
//
// The set of labels depends on the heat pump model and on the user's
// configuration, so the metrics are recognized by aliases (compared once
// lowercased and stripped of everything but letters and digits) and only the
// ones the board actually sends are published.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
} from '@gladysassistant/integration-sdk';

// Keys of the metrics: they are also the feature keys, which are forever.
export const METRIC = {
  OUTDOOR_TEMPERATURE: 'outdoor_temperature',
  LEAVING_WATER_TEMPERATURE: 'leaving_water_temperature',
  RETURN_WATER_TEMPERATURE: 'return_water_temperature',
  DHW_TEMPERATURE: 'dhw_temperature',
  ROOM_TEMPERATURE: 'room_temperature',
  DEFROST: 'defrost',
};

const temperature = (key, name, aliases, min, max) => ({
  key,
  name,
  aliases,
  category: DEVICE_FEATURE_CATEGORIES.TEMPERATURE_SENSOR,
  type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
  unit: DEVICE_FEATURE_UNITS.CELSIUS,
  min,
  max,
});

export const METRICS = [
  temperature(
    METRIC.OUTDOOR_TEMPERATURE,
    'Outdoor temperature',
    ['outdoorairtemp', 'outdoortemp', 'outsidetemp'],
    -40,
    60,
  ),
  temperature(
    METRIC.LEAVING_WATER_TEMPERATURE,
    'Leaving water temperature',
    ['leavingwatertemp', 'outletwatertemp', 'flowtemp'],
    0,
    90,
  ),
  temperature(
    METRIC.RETURN_WATER_TEMPERATURE,
    'Return water temperature',
    ['inletwatertemp', 'returnwatertemp'],
    0,
    90,
  ),
  temperature(
    METRIC.DHW_TEMPERATURE,
    'Hot water tank temperature',
    ['dhwtanktemp', 'tanktemp', 'dhwtemp'],
    0,
    90,
  ),
  temperature(
    METRIC.ROOM_TEMPERATURE,
    'Room temperature',
    ['roomtemp', 'indoortemp', 'roomairtemp'],
    0,
    50,
  ),
  {
    key: METRIC.DEFROST,
    name: 'Defrost',
    aliases: ['defrost'],
    category: DEVICE_FEATURE_CATEGORIES.SWITCH,
    type: DEVICE_FEATURE_TYPES.SWITCH.BINARY,
    min: 0,
    max: 1,
    binary: true,
  },
];

const normalize = (label) =>
  String(label)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

const TRUTHY = new Set(['on', 'true', 'yes', 'active', 'running', '1']);

function toNumber(value, binary) {
  if (binary) {
    if (typeof value === 'string') {
      return TRUTHY.has(value.trim().toLowerCase()) ? 1 : 0;
    }
    return value ? 1 : 0;
  }
  if (value === null || value === '' || typeof value === 'boolean') {
    return undefined;
  }
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
}

/**
 * Read an `ATTR` payload.
 * @returns {Record<string, number>} metric key -> value; empty when the payload is not usable
 */
export function parseAttributes(payload) {
  let object;
  try {
    object = JSON.parse(payload);
  } catch {
    return {};
  }
  if (object === null || typeof object !== 'object' || Array.isArray(object)) {
    return {};
  }
  const labels = Object.entries(object).map(([label, value]) => [normalize(label), value]);
  const values = {};
  for (const metric of METRICS) {
    const found = labels.find(([label]) => metric.aliases.some((alias) => label.includes(alias)));
    const value = found ? toNumber(found[1], metric.binary) : undefined;
    if (value !== undefined) {
      values[metric.key] = value;
    }
  }
  return values;
}

/** Read the `LWT` payload: true when the board says it is online. */
export function parseAvailability(payload) {
  return payload.trim().toLowerCase() === 'online';
}
