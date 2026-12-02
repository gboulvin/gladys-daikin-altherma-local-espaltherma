// -----------------------------------------------------------------------------
// Minimal MQTT 3.1.1 client (subscribe only, QoS 0/1).
//
// ESPAltherma, the ESP32 board plugged on the Daikin X10A port, publishes what
// it reads on an MQTT broker. The SDK is the integration's only dependency, so
// instead of pulling a library for three packet types, this file speaks the
// small part of the protocol needed to receive those messages: CONNECT,
// SUBSCRIBE, PUBLISH (in), PINGREQ, plus PUBACK for QoS 1 deliveries.
//
// The socket is injectable (`connectSocket`) so the tests never open one.
// -----------------------------------------------------------------------------

import net from 'node:net';

const PACKET = {
  CONNECT: 1,
  CONNACK: 2,
  PUBLISH: 3,
  PUBACK: 4,
  SUBSCRIBE: 8,
  SUBACK: 9,
  PINGREQ: 12,
  PINGRESP: 13,
  DISCONNECT: 14,
};

const CONNACK_ERRORS = {
  1: 'unacceptable protocol version',
  2: 'identifier rejected',
  3: 'broker unavailable',
  4: 'bad user name or password',
  5: 'not authorized',
};

function encodeString(value) {
  const body = Buffer.from(value, 'utf8');
  const length = Buffer.alloc(2);
  length.writeUInt16BE(body.length);
  return Buffer.concat([length, body]);
}

function encodeRemainingLength(length) {
  const bytes = [];
  let rest = length;
  do {
    let byte = rest % 128;
    rest = Math.floor(rest / 128);
    if (rest > 0) {
      byte |= 0x80;
    }
    bytes.push(byte);
  } while (rest > 0);
  return Buffer.from(bytes);
}

function encodePacket(type, flags, body = Buffer.alloc(0)) {
  return Buffer.concat([
    Buffer.from([(type << 4) | flags]),
    encodeRemainingLength(body.length),
    body,
  ]);
}

export function encodeConnect({ clientId, username, password, keepAlive }) {
  let flags = 0x02; // clean session
  const payload = [encodeString(clientId)];
  if (username) {
    flags |= 0x80;
    payload.push(encodeString(username));
    if (password) {
      flags |= 0x40;
      payload.push(encodeString(password));
    }
  }
  const header = Buffer.concat([encodeString('MQTT'), Buffer.from([4, flags, 0, 0])]);
  header.writeUInt16BE(keepAlive, header.length - 2);
  return encodePacket(PACKET.CONNECT, 0, Buffer.concat([header, ...payload]));
}

export function encodeSubscribe(packetId, topics) {
  const id = Buffer.alloc(2);
  id.writeUInt16BE(packetId);
  const filters = topics.flatMap((topic) => [encodeString(topic), Buffer.from([0])]);
  return encodePacket(PACKET.SUBSCRIBE, 0x02, Buffer.concat([id, ...filters]));
}

/**
 * Cut the complete packets out of a buffer.
 * @returns {{ packets: {type: number, flags: number, body: Buffer}[], rest: Buffer }}
 */
export function decodePackets(buffer) {
  const packets = [];
  let offset = 0;
  while (offset + 2 <= buffer.length) {
    let length = 0;
    let multiplier = 1;
    let cursor = offset + 1;
    let complete = false;
    while (cursor < buffer.length && cursor < offset + 5) {
      const byte = buffer[cursor];
      cursor += 1;
      length += (byte & 0x7f) * multiplier;
      multiplier *= 128;
      if ((byte & 0x80) === 0) {
        complete = true;
        break;
      }
    }
    if (!complete || cursor + length > buffer.length) {
      break;
    }
    packets.push({
      type: buffer[offset] >> 4,
      flags: buffer[offset] & 0x0f,
      body: buffer.subarray(cursor, cursor + length),
    });
    offset = cursor + length;
  }
  return { packets, rest: buffer.subarray(offset) };
}

/** Read an incoming PUBLISH: topic, payload (utf8) and the id to acknowledge. */
export function decodePublish({ flags, body }) {
  const topicLength = body.readUInt16BE(0);
  const topic = body.toString('utf8', 2, 2 + topicLength);
  const qos = (flags >> 1) & 0x03;
  let cursor = 2 + topicLength;
  let packetId = null;
  if (qos > 0) {
    packetId = body.readUInt16BE(cursor);
    cursor += 2;
  }
  return { topic, payload: body.toString('utf8', cursor), qos, packetId };
}

/**
 * Connect to a broker and keep the subscription alive: reconnects by itself,
 * with a pause, until `stop()`.
 *
 * `onStatus(connected, reason)` fires on every change of the broker link.
 * `onMessage(topic, payload)` fires for every message received.
 */
export function createMqttClient({
  host,
  port,
  username,
  password,
  clientId,
  topics,
  onMessage,
  onStatus = () => {},
  connectSocket = (p, h) => net.connect({ port: p, host: h }),
  keepAliveSeconds = 30,
  reconnectDelayMs = 10_000,
}) {
  let socket = null;
  let stopped = false;
  let connected = false;
  let pending = Buffer.alloc(0);
  let pingTimer = null;
  let reconnectTimer = null;

  function setConnected(value, reason) {
    if (connected !== value) {
      connected = value;
      onStatus(value, reason);
    }
  }

  function scheduleReconnect() {
    if (stopped || reconnectTimer) {
      return;
    }
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      open();
    }, reconnectDelayMs);
    reconnectTimer.unref?.();
  }

  function handlePacket(packet) {
    if (packet.type === PACKET.CONNACK) {
      const code = packet.body[1];
      if (code === 0) {
        socket.write(encodeSubscribe(1, topics));
      } else {
        socket.destroy();
        onStatus(false, `refused by the broker: ${CONNACK_ERRORS[code] ?? `code ${code}`}`);
      }
    } else if (packet.type === PACKET.SUBACK) {
      setConnected(true);
    } else if (packet.type === PACKET.PUBLISH) {
      const message = decodePublish(packet);
      if (message.qos === 1) {
        const id = Buffer.alloc(2);
        id.writeUInt16BE(message.packetId);
        socket.write(encodePacket(PACKET.PUBACK, 0, id));
      }
      onMessage(message.topic, message.payload);
    }
  }

  function open() {
    pending = Buffer.alloc(0);
    const current = connectSocket(port, host);
    socket = current;
    current.on('connect', () => {
      current.write(encodeConnect({ clientId, username, password, keepAlive: keepAliveSeconds }));
      pingTimer = setInterval(
        () => current.write(encodePacket(PACKET.PINGREQ, 0)),
        keepAliveSeconds * 500,
      );
      pingTimer.unref?.();
    });
    current.on('data', (chunk) => {
      const { packets, rest } = decodePackets(Buffer.concat([pending, chunk]));
      pending = rest;
      packets.forEach(handlePacket);
    });
    // A socket error is always followed by 'close': one place to recover.
    current.on('error', (err) => onStatus(false, err.message));
    current.on('close', () => {
      clearInterval(pingTimer);
      setConnected(false, 'connection lost');
      scheduleReconnect();
    });
  }

  open();

  return {
    isConnected: () => connected,
    stop() {
      stopped = true;
      clearTimeout(reconnectTimer);
      clearInterval(pingTimer);
      if (socket && !socket.destroyed) {
        socket.write(encodePacket(PACKET.DISCONNECT, 0));
        socket.end();
      }
    },
  };
}
