import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import Event from '../models/Event.js';
import Pitch from '../models/Pitch.js';
import Scorecard from '../models/Scorecard.js';
import Startup from '../models/Startup.js';
import { protect, authorize } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import { publicPitch } from '../utils/publicPitch.js';

const router = Router();
const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i);

const createPitchSchema = z.object({
  startupId: objectIdSchema,
  eventId: objectIdSchema.optional(),
  mode: z.enum(['LIVE', 'PRACTICE']).optional()
}).strict().superRefine((data, context) => {
  const expectedMode = data.eventId ? 'LIVE' : 'PRACTICE';
  if (data.mode && data.mode !== expectedMode) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['mode'],
      message: `mode must be ${expectedMode} for this pitch`
    });
  }
});

const handleAsync = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

const findPitchId = (id) => mongoose.isValidObjectId(id);

router.use(protect);

router.post('/', authorize('FOUNDER', 'HOST'), validateBody(createPitchSchema), handleAsync(async (req, res) => {
  const startup = await Startup.findById(req.body.startupId);

  if (!startup) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Startup not found' }
    });
  }

  if (req.user.role === 'FOUNDER' && !startup.ownerId.equals(req.user._id)) {
    return res.status(403).json({
      success: false,
      error: { code: 'FORBIDDEN', message: 'You can only create pitches for your own startups' }
    });
  }

  let event = null;
  if (req.body.eventId) {
    event = await Event.findById(req.body.eventId);
    if (!event) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Event not found' }
      });
    }
    if (req.user.role === 'HOST' && !event.hostId.equals(req.user._id)) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'You can only create pitches for your own events' }
      });
    }
  } else if (req.user.role === 'HOST') {
    return res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: 'Hosts must create pitches for an event' }
    });
  }

  const pitch = await Pitch.create({
    startupId: startup._id,
    eventId: event?._id,
    mode: event ? 'LIVE' : 'PRACTICE',
    phase: 'LOBBY'
  });

  if (event) {
    event.pitches.push(pitch._id);
    await event.save();
  }

  return res.status(201).json({ success: true, data: publicPitch(pitch, startup) });
}));

router.get('/:id/scorecard', authorize('FOUNDER', 'HOST'), handleAsync(async (req, res) => {
  if (!findPitchId(req.params.id)) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Pitch not found' }
    });
  }

  const pitch = await Pitch.findById(req.params.id);
  if (!pitch) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Pitch not found' }
    });
  }

  const [startup, event] = await Promise.all([
    Startup.findById(pitch.startupId).select('ownerId'),
    pitch.eventId ? Event.findById(pitch.eventId).select('hostId') : null
  ]);
  const isOwner = req.user.role === 'FOUNDER' && startup?.ownerId.equals(req.user._id);
  const isHost = req.user.role === 'HOST' && event?.hostId.equals(req.user._id);

  if (!isOwner && !isHost) {
    return res.status(403).json({
      success: false,
      error: { code: 'FORBIDDEN', message: 'You are not a participant in this pitch' }
    });
  }

  if (pitch.phase !== 'CLOSED') {
    return res.status(409).json({
      success: false,
      error: { code: 'PITCH_NOT_CLOSED', message: 'Scorecards are available after the pitch is closed' }
    });
  }

  const scorecard = await Scorecard.findOne({ pitchId: pitch._id });
  if (!scorecard) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Scorecard not found' }
    });
  }

  return res.status(200).json({ success: true, data: scorecard });
}));

router.get('/:id', handleAsync(async (req, res) => {
  if (!findPitchId(req.params.id)) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Pitch not found' }
    });
  }

  const pitch = await Pitch.findById(req.params.id);
  if (!pitch) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Pitch not found' }
    });
  }

  const [startup, event] = await Promise.all([
    Startup.findById(pitch.startupId),
    pitch.eventId ? Event.findById(pitch.eventId).select('hostId') : null
  ]);
  const isOwner = req.user.role === 'FOUNDER' && startup?.ownerId.equals(req.user._id);
  const isHost = req.user.role === 'HOST' && event?.hostId.equals(req.user._id);

  if (!isOwner && !isHost) {
    return res.status(403).json({
      success: false,
      error: { code: 'FORBIDDEN', message: 'You are not a participant in this pitch' }
    });
  }

  return res.status(200).json({ success: true, data: publicPitch(pitch, startup) });
}));

export default router;
