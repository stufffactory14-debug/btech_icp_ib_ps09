#Importing necessary functions from stage.handlers/
import { pitchRoomName, sanitizePublicPayload } from './stage.handlers.js';

const REACTION_EVENT = 'audience:reaction';
const AUDIENCE_ERROR_EVENT = 'audience:error';
const reactionTimes = new Map();
const votedDevices = new Set();
const lastPollBroadcasts = new Map();

function responseError(error) {
  return {
    success: false,
    error: {
      code: error.code ?? 'INTERNAL_ERROR',
      message: error.message ?? 'Unable to process audience event',
      ...(error.details ? { details: error.details } : {})
    }
  };
}

function makeError(code, message, status = 400) {
  const error = new Error(message);
  error.code = code;
  error.status = status;
  return error;
}

function respond(socket, acknowledge, response) {
  const publicResponse = sanitizePublicPayload(response);
  if (typeof acknowledge === 'function') acknowledge(publicResponse);
  else socket.emit(AUDIENCE_ERROR_EVENT, publicResponse);
}

function getDeviceHash(socket) {
  return socket.data?.deviceHash;
}

function getVoteCounts(poll) {
  if (poll.votes instanceof Map) return Object.fromEntries(poll.votes.entries());
  return { ...(poll.votes ?? {}) };
}

export function broadcastPollResults(io, pitchId, pollId, results, now = Date.now(), lastBroadcasts = lastPollBroadcasts) {
  const key = `${pitchId}:${pollId}`;
  const lastBroadcast = lastBroadcasts.get(key);
  if (lastBroadcast !== undefined && now - lastBroadcast < 1000) return false;
  lastBroadcasts.set(key, now);
  io.to(pitchRoomName(pitchId)).emit('poll:results', sanitizePublicPayload({
    pitchId,
    pollId,
    results
  }));
  return true;
}

export function registerAudienceHandlers(io, socket, {
  getPoll,
  recordVote,
  getPollResults,
  authorizeAudience,
  reactionLimit = 5,
  reactionWindowMs = 1000
} = {}) {
  socket.on('audience:react', async (payload = {}, acknowledge) => {
    try {
      const deviceHash = getDeviceHash(socket);
      if (!deviceHash) throw makeError('VALIDATION_ERROR', 'A device hash is required');
      if (typeof payload.reaction !== 'string' || payload.reaction.trim().length === 0) {
        throw makeError('VALIDATION_ERROR', 'Reaction is required');
      }
      if (typeof authorizeAudience === 'function' && !(await authorizeAudience(socket, payload))) {
        throw makeError('FORBIDDEN', 'Audience access is required', 403);
      }

      const now = Date.now();
      const previous = (reactionTimes.get(String(deviceHash)) ?? [])
        .filter((timestamp) => now - timestamp < reactionWindowMs);
      if (previous.length >= reactionLimit) {
        throw makeError('RATE_LIMITED', 'Reaction rate limit exceeded', 429);
      }
      previous.push(now);
      reactionTimes.set(String(deviceHash), previous);

      io.to(pitchRoomName(payload.pitchId)).emit(REACTION_EVENT, sanitizePublicPayload({
        pitchId: payload.pitchId,
        reaction: payload.reaction.trim()
      }));
      if (typeof acknowledge === 'function') acknowledge({ success: true });
    } catch (error) {
      respond(socket, acknowledge, responseError(error));
    }
  });
  socket.on('audience:vote', async (payload = {}, acknowledge) => {
    try {
      const deviceHash = getDeviceHash(socket);
      if (!deviceHash) throw makeError('VALIDATION_ERROR', 'A device hash is required');
      if (typeof authorizeAudience === 'function' && !(await authorizeAudience(socket, payload))) {
        throw makeError('FORBIDDEN', 'Audience access is required', 403);
      }
      if (typeof getPoll !== 'function') {
        throw makeError('HANDLER_NOT_CONFIGURED', 'Poll lookup is not configured', 500);
      }

      const poll = await getPoll(payload.pollId, payload.pitchId);
      if (!poll) throw makeError('POLL_NOT_FOUND', 'Poll was not found', 404);
      const voterHashes = poll.voterHashes ?? [];
      const voteKey = `${String(payload.pollId)}:${String(deviceHash)}`;
      if (voterHashes.includes(String(deviceHash)) || votedDevices.has(voteKey)) {
        throw makeError('ALREADY_VOTED', 'This device has already voted in this poll', 409);
      }

      const optionIndex = typeof payload.option === 'number'
        ? payload.option
        : poll.options?.indexOf(payload.option);
      if (!Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex >= (poll.options?.length ?? 0)) {
        throw makeError('INVALID_POLL_OPTION', 'Vote option is not part of this poll');
      }

      votedDevices.add(voteKey);
      try {
        if (typeof recordVote === 'function') {
          await recordVote(poll, optionIndex, String(deviceHash));
        } else {
          poll.voterHashes ??= [];
          poll.voterHashes.push(String(deviceHash));
          const votes = poll.votes;
          if (votes instanceof Map) {
            const option = poll.options[optionIndex];
            votes.set(option, (votes.get(option) ?? 0) + 1);
          } else {
            const option = poll.options[optionIndex];
            poll.votes = { ...votes, [option]: Number(votes?.[option] ?? 0) + 1 };
          }
        }
      } catch (error) {
        votedDevices.delete(voteKey);
        throw error;
      }

      const results = typeof getPollResults === 'function'
        ? await getPollResults(poll)
        : getVoteCounts(poll);
      broadcastPollResults(io, payload.pitchId, payload.pollId, results, Date.now(), lastPollBroadcasts);
      if (typeof acknowledge === 'function') {
        acknowledge(sanitizePublicPayload({ success: true, data: { results } }));
      }
    } catch (error) {
      respond(socket, acknowledge, responseError(error));
    }
  });
}
