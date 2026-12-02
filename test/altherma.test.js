import { test } from 'node:test';
import assert from 'node:assert/strict';
import { METRIC, parseAttributes, parseAvailability } from '../src/altherma.js';

test('known ESPAltherma labels become metrics', () => {
  const values = parseAttributes(
    JSON.stringify({
      'Outdoor air temp.': 4.5,
      'Leaving water temp. before BUH': '35.2',
      'Inlet water temp.': 30,
      'DHW tank temp.': 48,
      'Defrost Operation': 'ON',
      'Something else': 12,
    }),
  );
  assert.deepEqual(values, {
    [METRIC.OUTDOOR_TEMPERATURE]: 4.5,
    [METRIC.LEAVING_WATER_TEMPERATURE]: 35.2,
    [METRIC.RETURN_WATER_TEMPERATURE]: 30,
    [METRIC.DHW_TEMPERATURE]: 48,
    [METRIC.DEFROST]: 1,
  });
});

test('binary values are read from numbers and words', () => {
  assert.equal(parseAttributes('{"Defrost":0}')[METRIC.DEFROST], 0);
  assert.equal(parseAttributes('{"Defrost":"OFF"}')[METRIC.DEFROST], 0);
  assert.equal(parseAttributes('{"Defrost":true}')[METRIC.DEFROST], 1);
});

test('unusable payloads give no value', () => {
  assert.deepEqual(parseAttributes('not json'), {});
  assert.deepEqual(parseAttributes('[1,2]'), {});
  assert.deepEqual(parseAttributes('null'), {});
  assert.deepEqual(parseAttributes('{"Outdoor air temp.":"n/a"}'), {});
  assert.deepEqual(parseAttributes('{"Outdoor air temp.":null}'), {});
});

test('the last will tells whether the board is online', () => {
  assert.equal(parseAvailability('Online'), true);
  assert.equal(parseAvailability('Offline'), false);
});
