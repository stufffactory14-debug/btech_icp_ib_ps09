export const PITCH_ROOM_PREFIX = 'pitch:';
export const STAGE_EVENTS = Object.freeze([
  'stage:phase',
  'shark:speaking',
  'transcript:delta',
  'offer:new',
  'offer:updated'
]);



export function pitchRoomName(pitchId) {
  if (pitchId === undefined || pitchId === null || String(pitchId).length === 0) {
    throw new TypeError('pitchId is required');
  }
  return `${PITCH_ROOM_PREFIX}${pitchId}`;
}

export async function joinPitchRoom(socket, pitchId, authorizeRoom) {
  if (typeof authorizeRoom !== 'function') {
    throw new TypeError('A pitch room authorizer is required');
  }
  if (!(await authorizeRoom(socket, pitchId))) {
    const error = new Error('Access to this pitch room is forbidden');
    error.code = 'FORBIDDEN';
    error.status = 403;
    throw error;
  }
  const room = pitchRoomName(pitchId);
  await socket.join(room);
  return room;
}

export function sanitizePublicPayload(value) {
  if (value === null || value === undefined || typeof value !== 'object') return value;
  if (value instanceof Date) return value.toISOString();
  if (typeof value.toObject === 'function') {
    return sanitizePublicPayload(value.toObject({ depopulate: true }));
  }
  if (value instanceof Map) {
    return Object.fromEntries([...value.entries()].map(([key, item]) => [key, sanitizePublicPayload(item)]));
  }
  if (Array.isArray(value)) return value.map(sanitizePublicPayload);

  const sanitized = {};
  for (const [key, item] of Object.entries(value)) {
    if (['evals', 'privateeval', 'privateevals', 'privateevaluations', 'budgetleft'].includes(key.toLowerCase())) {
      continue;
    }
    sanitized[key] = sanitizePublicPayload(item);
  }
  return sanitized;
}

export function emitStageEvent(io, pitchId, event, payload) {
  if (!STAGE_EVENTS.includes(event)) {
    throw new TypeError(`Unsupported public stage event: ${event}`);
  }
  io.to(pitchRoomName(pitchId)).emit(event, sanitizePublicPayload(payload));
}

function acknowledgementError(error) {
  return {
    success: false,
    error: {
      code: error.code ?? 'INTERNAL_ERROR',
      message: error.message ?? 'Unable to process founder answer',
      ...(error.details ? { details: error.details } : {})
    }
  };
}

export function registerStageHandlers(io, socket, { onFounderAnswer, authorizeFounder } = {}) {
  socket.on('founder:answer', async (payload = {}, acknowledge) => {
    try {
      if (typeof payload.text !== 'string' || payload.text.trim().length === 0) {
        const error = new Error('Answer text is required');
        error.code = 'VALIDATION_ERROR';
        error.status = 400;
        throw error;
      }

      const authorized = typeof authorizeFounder === 'function'
        ? await authorizeFounder(socket, payload)
        : socket.data?.user?.role === 'FOUNDER';
      if (!authorized) {
        const error = new Error('Founder access is required to submit an answer');
        error.code = 'FORBIDDEN';
        error.status = 403;
        throw error;
      }
      if (typeof onFounderAnswer !== 'function') {
        const error = new Error('Founder answer handler is not configured');
        error.code = 'HANDLER_NOT_CONFIGURED';
        error.status = 500;
        throw error;
      }

      const result = await onFounderAnswer(payload, { socket, io });
      if (typeof acknowledge === 'function') {
        acknowledge({ success: true, data: sanitizePublicPayload(result) });
      }
    } catch (error) {
      const response = sanitizePublicPayload(acknowledgementError(error));
      if (typeof acknowledge === 'function') acknowledge(response);
      else socket.emit('stage:error', response);
    }
  });
}
