import assert from 'node:assert/strict';
import test from 'node:test';
import { broadcastPollResults, registerAudienceHandlers } from './audience.handlers.js';
import { sanitizePublicPayload } from './stage.handlers.js';

function makeSocket(deviceHash) {
  const handlers = new Map();
  const emitted = [];
  return {
    data: { deviceHash },
    handlers,
    emitted,
    on(event, handler) {
      handlers.set(event, handler);
    },
    emit(event, payload) {
      emitted.push({ event, payload });
    }
  };
}

function makeIo() {
  const emitted = [];
  return {
    emitted,
    to(room) {
      return {
        emit(event, payload) {
          emitted.push({ room, event, payload });
        }
      };
    }
  };
}

test('public socket payloads omit private evaluations and shark budgets recursively', () => {
  assert.deepEqual(sanitizePublicPayload({
    evals: { alpha: { score: 9 } },
    privateEval: { score: 1 },
    panel: [{ sharkKey: 'alpha', budgetLeft: 500, name: 'Alpha' }],
    offer: { amount: 100, budgetLeft: 20 }
  }), {
    panel: [{ sharkKey: 'alpha', name: 'Alpha' }],
    offer: { amount: 100 }
  });
});

test('audience votes are limited to one per device hash and poll', async () => {
  const socket = makeSocket('device-hash-vote-test');
  const io = makeIo();
  const poll = { options: ['yes', 'no'], votes: { yes: 0, no: 0 }, voterHashes: [] };
  registerAudienceHandlers(io, socket, { getPoll: async () => poll });
  const handler = socket.handlers.get('audience:vote');
  let firstResponse;
  await handler({ pitchId: 'pitch-vote-test', pollId: 'poll-vote-test', option: 0 }, (response) => {
    firstResponse = response;
  });
  let duplicateResponse;
  await handler({ pitchId: 'pitch-vote-test', pollId: 'poll-vote-test', option: 1 }, (response) => {
    duplicateResponse = response;
  });

  assert.equal(firstResponse.success, true);
  assert.equal(poll.votes.yes, 1);
  assert.equal(duplicateResponse.error.code, 'ALREADY_VOTED');
});

test('audience reactions are rate limited per device hash', async () => {
  const socket = makeSocket('device-hash-react-test');
  const io = makeIo();
  registerAudienceHandlers(io, socket, { reactionLimit: 2, reactionWindowMs: 10000 });
  const handler = socket.handlers.get('audience:react');
  const responses = [];
  for (let index = 0; index < 3; index += 1) {
    await handler({ pitchId: 'pitch-react-test', reaction: 'clap' }, (response) => responses.push(response));
  }

  assert.equal(responses[0].success, true);
  assert.equal(responses[1].success, true);
  assert.equal(responses[2].error.code, 'RATE_LIMITED');
  assert.equal(io.emitted.length, 2);
});

test('audience handlers do not trust a device hash supplied in the payload', async () => {
  const socket = makeSocket(undefined);
  const io = makeIo();
  registerAudienceHandlers(io, socket, {
    getPoll: async () => ({ options: ['yes'], votes: { yes: 0 }, voterHashes: [] })
  });

  const responses = [];
  await socket.handlers.get('audience:react')(
    { pitchId: 'pitch-untrusted-device', reaction: 'clap', deviceHash: 'spoofed-hash' },
    (response) => responses.push(response)
  );
  await socket.handlers.get('audience:vote')(
    { pitchId: 'pitch-untrusted-device', pollId: 'poll-untrusted-device', option: 0, deviceHash: 'spoofed-hash' },
    (response) => responses.push(response)
  );

  assert.equal(responses.length, 2);
  assert.ok(responses.every((response) => response.error.code === 'VALIDATION_ERROR'));
  assert.equal(io.emitted.length, 0);
});

test('poll result broadcasts are throttled to one per second', () => {
  const io = makeIo();
  const broadcasts = new Map();

  assert.equal(broadcastPollResults(io, 'pitch-throttle-test', 'poll-throttle-test', {}, 1000, broadcasts), true);
  assert.equal(broadcastPollResults(io, 'pitch-throttle-test', 'poll-throttle-test', {}, 1999, broadcasts), false);
  assert.equal(broadcastPollResults(io, 'pitch-throttle-test', 'poll-throttle-test', {}, 2000, broadcasts), true);
  assert.equal(io.emitted.length, 2);
});
