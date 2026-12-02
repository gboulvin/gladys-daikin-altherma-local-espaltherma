import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { resetRuntime, runtime } from '../src/devices/heatPump.js';
import { HEAT_PUMP_WIDGET, WIDGETS, describeLinkMessage, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';

const gladys = createFakeGladys();
const config = normalizeConfig({ mqtt_host: 'broker.local' });
const widget = WIDGETS[HEAT_PUMP_WIDGET];

const getContent = () =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config });

test('the content is valid in every link state', async () => {
  for (const [broker, board] of [
    [false, null],
    [true, true],
    [true, false],
  ]) {
    resetRuntime();
    runtime.brokerConnected = broker;
    runtime.boardOnline = board;
    assert.deepEqual(validateWidgetContent(await getContent()), []);
  }
  resetRuntime();
});

test('the live tiles reference features the integration publishes', async () => {
  const featureIds = new Set(
    buildDiscoveredDevices(gladys, config).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tiles = (await getContent()).components.filter((c) => c.device_feature);
  assert.ok(tiles.length >= 3);
  for (const tile of tiles) {
    assert.ok(featureIds.has(tile.device_feature), `unknown feature ${tile.device_feature}`);
  }
});

test('the button answers a toast in four languages, unknown actions fail', async () => {
  const buttons = (await getContent()).components.filter((c) => c.type === 'button');
  assert.equal(buttons.length, 1);
  const message = await widget.action(gladys, {
    actionKey: buttons[0].action.key,
    params: {},
    settings: {},
    config,
  });
  for (const lang of ['en', 'fr', 'de', 'es']) {
    assert.ok(message[lang] && message[lang].length <= 200);
  }
  await assert.rejects(
    widget.action(gladys, { actionKey: 'nope', params: {}, settings: {}, config }),
    /Unknown widget action/,
  );
});

test('the link message covers every state', () => {
  const base = { configured: true, brokerConnected: true, dataAgeSeconds: 12 };
  assert.match(describeLinkMessage({ ...base, configured: false }).en, /No MQTT broker/);
  assert.match(describeLinkMessage({ ...base, brokerConnected: false }).en, /unreachable/);
  assert.match(describeLinkMessage({ ...base, dataAgeSeconds: -1 }).en, /no data/);
  assert.match(describeLinkMessage(base).fr, /12 s/);
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
