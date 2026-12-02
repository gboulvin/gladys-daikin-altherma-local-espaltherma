import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { DEVICE_BLUEPRINTS, buildDiscoveredDevices } from '../src/devices/index.js';
import {
  CONNECTION_CHANGED_TRIGGER,
  DEFROST_STARTED_TRIGGER,
  describeLink,
  handleMessage,
  heatPump,
  resetRuntime,
} from '../src/devices/heatPump.js';
import { normalizeConfig } from '../src/config.js';

const config = normalizeConfig({ mqtt_host: 'broker.local' });

test('Gladys accepts the discovery payload', async () => {
  const gladys = createFakeGladys();
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  assert.equal(gladys.fake.discoveredDevices.length, DEVICE_BLUEPRINTS.length);
});

test('every feature carries the columns Gladys stores NOT NULL', () => {
  const gladys = createFakeGladys();
  for (const device of buildDiscoveredDevices(gladys, config)) {
    for (const feature of device.features) {
      for (const column of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
        assert.notEqual(feature[column], undefined, `${feature.external_id}: ${column}`);
      }
    }
  }
});

test('an ATTR message publishes the states of the known features', async () => {
  resetRuntime();
  const gladys = createFakeGladys();
  await handleMessage(
    gladys,
    config,
    'espaltherma/ATTR',
    '{"Outdoor air temp.":3.5,"DHW tank temp.":50}',
  );
  const published = gladys.fake.states.map((s) => [
    s.device_feature_external_id.split(':').pop(),
    s.state,
  ]);
  assert.deepEqual(published, [
    ['outdoor_temperature', 3.5],
    ['dhw_temperature', 50],
  ]);
  assert.ok(describeLink(config).dataAgeSeconds >= 0);
});

test('a message with no known value publishes nothing', async () => {
  resetRuntime();
  const gladys = createFakeGladys();
  await handleMessage(gladys, config, 'espaltherma/ATTR', '{"foo":1}');
  assert.equal(gladys.fake.states.length, 0);
});

test('defrost_started fires once per start, with its declared data', async () => {
  resetRuntime();
  const gladys = createFakeGladys();
  const send = (defrost) =>
    handleMessage(
      gladys,
      config,
      'espaltherma/ATTR',
      JSON.stringify({ 'Defrost Operation': defrost, 'Outdoor air temp.': -2 }),
    );
  await send(1); // unknown before: no event
  await send(0);
  await send(1);
  await send(1);
  assert.equal(gladys.fake.sceneEvents.length, 1);
  assert.equal(gladys.fake.sceneEvents[0].key, DEFROST_STARTED_TRIGGER);
  assert.equal(gladys.fake.sceneEvents[0].data.outdoor_temperature, -2);
  assert.equal(gladys.fake.sceneEvents[0].data.device, heatPump.deviceExternalId(gladys));
});

test('connection_changed fires on each change of the board last will', async () => {
  resetRuntime();
  const gladys = createFakeGladys();
  await handleMessage(gladys, config, 'espaltherma/LWT', 'Online');
  await handleMessage(gladys, config, 'espaltherma/LWT', 'Online');
  await handleMessage(gladys, config, 'espaltherma/LWT', 'Offline');
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => [e.key, e.data.status]),
    [
      [CONNECTION_CHANGED_TRIGGER, 'online'],
      [CONNECTION_CHANGED_TRIGGER, 'offline'],
    ],
  );
  assert.equal(describeLink(config).boardOnline, false);
});

test('without a broker, startPush only reports the missing configuration', () => {
  const gladys = createFakeGladys();
  const stop = heatPump.startPush(gladys, normalizeConfig());
  assert.equal(typeof stop, 'function');
  stop();
});
