// -----------------------------------------------------------------------------
// Integration configuration.
//
// Filled in by the user in Gladys from the `config_schema` of the manifest; the
// SDK fetches it (`gladys.getConfig()`) and notifies each change
// (`gladys.onConfigUpdated()`). This module provides the defaults and
// normalizes the received object, so the rest of the code never meets
// `undefined`.
// -----------------------------------------------------------------------------

// Defaults: they MUST stay consistent with the `default` values declared in the
// `config_schema` of the manifest (the host has none: the user must give it).
export const DEFAULT_CONFIG = {
  mqtt_port: 1883,
  topic_prefix: 'espaltherma',
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const port = Number(raw.mqtt_port ?? DEFAULT_CONFIG.mqtt_port);
  // Slashes at the ends would build topics the board never publishes on.
  const prefix = String(raw.topic_prefix ?? '')
    .trim()
    .replace(/^\/+|\/+$/g, '');
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    mqtt_host: String(raw.mqtt_host ?? '').trim(),
    mqtt_port: Number.isInteger(port) && port > 0 && port < 65536 ? port : DEFAULT_CONFIG.mqtt_port,
    mqtt_username: String(raw.mqtt_username ?? '').trim(),
    mqtt_password: String(raw.mqtt_password ?? ''),
    topic_prefix: prefix || DEFAULT_CONFIG.topic_prefix,
  };
}
