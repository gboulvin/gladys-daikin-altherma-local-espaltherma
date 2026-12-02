import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { resetRuntime, runtime } from '../src/devices/heatPump.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { normalizeConfig } from '../src/config.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({ mqtt_host: 'broker.local' });

test('check_connection reports the link and only the declared outputs', async () => {
  resetRuntime();
  const gladys = createFakeGladys();
  const idle = await SCENE_ACTIONS.check_connection(gladys, { fields: {}, config });
  assert.deepEqual(idle, { broker_connected: false, board_online: false, data_age_seconds: -1 });

  runtime.brokerConnected = true;
  runtime.boardOnline = true;
  runtime.lastDataAt = Date.now() - 5000;
  const live = await SCENE_ACTIONS.check_connection(gladys, { fields: {}, config });
  assert.equal(live.broker_connected, true);
  assert.equal(live.board_online, true);
  assert.ok(live.data_age_seconds >= 5);

  const declared = manifest.scene_actions
    .find((a) => a.key === 'check_connection')
    .outputs.map((o) => o.key);
  assert.deepEqual(Object.keys(live).sort(), declared.sort());
  resetRuntime();
});

test('the trigger data only carries declared keys', async () => {
  const { handleMessage } = await import('../src/devices/heatPump.js');
  resetRuntime();
  const gladys = createFakeGladys();
  await handleMessage(gladys, config, 'espaltherma/ATTR', '{"Defrost":0}');
  await handleMessage(gladys, config, 'espaltherma/ATTR', '{"Defrost":1}');
  await handleMessage(gladys, config, 'espaltherma/LWT', 'Offline');
  assert.equal(gladys.fake.sceneEvents.length, 2);
  for (const { key, data } of gladys.fake.sceneEvents) {
    const trigger = manifest.scene_triggers.find((t) => t.key === key);
    const declared = [...trigger.fields, ...trigger.variables].map((f) => f.key);
    for (const name of Object.keys(data)) {
      assert.ok(declared.includes(name), `${key}: data.${name} would be dropped`);
    }
  }
});
