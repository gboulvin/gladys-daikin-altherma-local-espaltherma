// -----------------------------------------------------------------------------
// Scene actions (SDK v0.14+, Gladys 5.1+), declared in the manifest
// `scene_actions` and registered by index.js with `gladys.onSceneAction`.
//
// Scene TRIGGERS are the other direction: the heat pump device fires them, see
// src/devices/heatPump.js.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { describeLink } from './devices/heatPump.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Reports the state of the link with the heat pump, for the scene author to
  // gate the following actions on (a scene action is never a condition).
  async check_connection(gladys, { config }) {
    logger.info('Scene action check_connection');
    const link = describeLink(config);
    return {
      broker_connected: link.brokerConnected,
      board_online: link.boardOnline === true,
      data_age_seconds: link.dataAgeSeconds,
    };
  },
};
