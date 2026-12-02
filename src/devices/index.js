// -----------------------------------------------------------------------------
// Device registry.
//
// Each device type lives in its own file and exposes:
//   - key                        : short identifier (used in logs)
//   - deviceExternalId(gladys)   : the device external_id (for dispatch)
//   - buildDevice(gladys, config): the discovery payload sent to Gladys. Every
//     feature carries `name`, `min`, `max`, `read_only` and `has_feedback`
//   - startPush(gladys, config)  : subscribe to the real-time stream, returns
//     the cleanup function
//   - sceneTriggers              : keys of the manifest `scene_triggers` the
//     device fires with `gladys.publishSceneEvent`
// -----------------------------------------------------------------------------

import { heatPump } from './heatPump.js';

export const DEVICE_BLUEPRINTS = [heatPump];

// Every scene trigger key the devices fire: each one must be declared in the
// manifest `scene_triggers` field, or the core answers 404 (see the tests).
export const SCENE_TRIGGER_KEYS = DEVICE_BLUEPRINTS.flatMap((bp) => bp.sceneTriggers ?? []);

/**
 * Build the discovery payload for Gladys (all devices).
 */
export function buildDiscoveredDevices(gladys, config) {
  return DEVICE_BLUEPRINTS.map((bp) => bp.buildDevice(gladys, config));
}
