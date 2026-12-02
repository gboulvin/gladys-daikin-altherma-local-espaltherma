import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, normalizeConfig } from '../src/config.js';

test('an empty config falls back to the defaults, without a broker', () => {
  const config = normalizeConfig();
  assert.equal(config.mqtt_host, '');
  assert.equal(config.mqtt_port, DEFAULT_CONFIG.mqtt_port);
  assert.equal(config.topic_prefix, 'espaltherma');
});

test('the form values are cleaned', () => {
  const config = normalizeConfig({
    mqtt_host: ' 192.168.1.10 ',
    mqtt_port: '1884',
    topic_prefix: '/home/pac/',
  });
  assert.equal(config.mqtt_host, '192.168.1.10');
  assert.equal(config.mqtt_port, 1884);
  assert.equal(config.topic_prefix, 'home/pac');
});

test('an invalid port falls back to the default', () => {
  assert.equal(normalizeConfig({ mqtt_port: 'abc' }).mqtt_port, 1883);
  assert.equal(normalizeConfig({ mqtt_port: 70000 }).mqtt_port, 1883);
});
