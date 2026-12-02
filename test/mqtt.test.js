import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import {
  createMqttClient,
  decodePackets,
  decodePublish,
  encodeConnect,
  encodeSubscribe,
} from '../src/mqtt.js';

// A socket that records what is written and lets the test play the broker.
function fakeSocket() {
  const socket = new EventEmitter();
  socket.written = [];
  socket.destroyed = false;
  socket.write = (buffer) => socket.written.push(buffer);
  socket.end = () => {};
  socket.destroy = () => {
    socket.destroyed = true;
  };
  return socket;
}

function publishPacket(topic, payload, qos = 0) {
  const t = Buffer.from(topic);
  const body = Buffer.concat([
    Buffer.from([t.length >> 8, t.length & 0xff]),
    t,
    ...(qos ? [Buffer.from([0, 7])] : []),
    Buffer.from(payload),
  ]);
  return Buffer.concat([Buffer.from([0x30 | (qos << 1), body.length]), body]);
}

const CONNACK_OK = Buffer.from([0x20, 2, 0, 0]);
const SUBACK = Buffer.from([0x90, 3, 0, 1, 0]);

test('CONNECT carries the credentials and SUBSCRIBE the topics', () => {
  const connect = encodeConnect({ clientId: 'abc', username: 'u', password: 'p', keepAlive: 30 });
  assert.equal(connect[0], 0x10);
  assert.equal(connect.toString('latin1', 2, 8), '\0\x04MQTT');
  assert.equal(connect[9], 0xc2, 'clean session + user + password');
  assert.ok(connect.includes(Buffer.from('abc')) && connect.includes(Buffer.from('p')));
  const noAuth = encodeConnect({ clientId: 'abc', username: '', password: '', keepAlive: 30 });
  assert.equal(noAuth[9], 0x02);
  const subscribe = encodeSubscribe(1, ['a/ATTR', 'a/LWT']);
  assert.equal(subscribe[0], 0x82);
  assert.ok(subscribe.includes(Buffer.from('a/LWT')));
});

test('packets split across chunks are reassembled, long bodies included', () => {
  const big = publishPacket('t', 'x'.repeat(300));
  // 300+ bytes: a two-byte remaining length, built by hand.
  const body = big.subarray(2);
  const long = Buffer.concat([
    Buffer.from([0x30, (body.length % 128) | 0x80, Math.floor(body.length / 128)]),
    body,
  ]);
  const first = decodePackets(long.subarray(0, 10));
  assert.equal(first.packets.length, 0);
  const second = decodePackets(Buffer.concat([first.rest, long.subarray(10)]));
  assert.equal(second.packets.length, 1);
  assert.equal(decodePublish(second.packets[0]).payload.length, 300);
});

test('the client subscribes after CONNACK and delivers messages', async () => {
  const socket = fakeSocket();
  const messages = [];
  const statuses = [];
  const client = createMqttClient({
    host: 'broker',
    port: 1883,
    clientId: 'c',
    topics: ['espaltherma/ATTR'],
    connectSocket: () => socket,
    onMessage: (topic, payload) => messages.push([topic, payload]),
    onStatus: (connected) => statuses.push(connected),
  });
  socket.emit('connect');
  assert.equal(socket.written[0][0], 0x10, 'CONNECT first');
  socket.emit('data', CONNACK_OK);
  assert.equal(socket.written[1][0], 0x82, 'then SUBSCRIBE');
  socket.emit('data', Buffer.concat([SUBACK, publishPacket('espaltherma/ATTR', '{"a":1}')]));
  assert.deepEqual(statuses, [true]);
  assert.deepEqual(messages, [['espaltherma/ATTR', '{"a":1}']]);
  assert.equal(client.isConnected(), true);
  client.stop();
});

test('a QoS 1 message is acknowledged', () => {
  const socket = fakeSocket();
  const client = createMqttClient({
    host: 'b',
    port: 1,
    clientId: 'c',
    topics: ['t'],
    connectSocket: () => socket,
    onMessage: () => {},
  });
  socket.emit('data', publishPacket('t', 'v', 1));
  assert.deepEqual([...socket.written.at(-1)], [0x40, 2, 0, 7]);
  client.stop();
});

test('a refused login is reported, a lost connection triggers a reconnection', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  const sockets = [];
  const statuses = [];
  const client = createMqttClient({
    host: 'b',
    port: 1,
    clientId: 'c',
    topics: ['t'],
    connectSocket: () => {
      sockets.push(fakeSocket());
      return sockets.at(-1);
    },
    onMessage: () => {},
    onStatus: (connected, reason) => statuses.push([connected, reason]),
    reconnectDelayMs: 1000,
  });
  sockets[0].emit('connect');
  sockets[0].emit('data', Buffer.from([0x20, 2, 0, 4]));
  assert.match(statuses[0][1], /bad user name or password/);
  assert.equal(sockets[0].destroyed, true);
  sockets[0].emit('close');
  t.mock.timers.tick(1000);
  assert.equal(sockets.length, 2, 'reconnected');
  sockets[1].emit('connect');
  sockets[1].emit('data', CONNACK_OK);
  sockets[1].emit('data', SUBACK);
  sockets[1].emit('close');
  assert.deepEqual(statuses.at(-1), [false, 'connection lost']);
  client.stop();
  t.mock.timers.tick(5000);
  assert.equal(sockets.length, 2, 'stop() cancels the pending reconnection');
});
