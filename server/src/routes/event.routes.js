import { Router } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import Event from '../models/Event.js';
import Pitch from '../models/Pitch.js';
import Shark from '../models/Shark.js';
import Startup from '../models/Startup.js';
import { protect, authorize } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import { publicPitch } from '../utils/publicPitch.js';

const router = Router();
const ACTIVE_PHASES = ['LOBBY', 'PITCH', 'QNA', 'OFFERS', 'NEGOTIATION', 'DEAL', 'NO_DEAL'];

const createEventSchema = z.object({
  name: z.string().trim().min(1).max(120),
  season: z.number().int().positive()
}).strict();

const handleAsync = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

const publicEvent = (event) => ({
  id: event.id,
  name: event.name,
  season: event.season,
  audienceCode: event.audienceCode,
  panel: event.panel.map(({ sharkKey }) => ({ sharkKey })),
  createdAt: event.createdAt,
  updatedAt: event.updatedAt
});

router.get('/audience/:code', handleAsync(async (req, res) => {
  const audienceCode = req.params.code.toUpperCase();
  const event = await Event.findOne({ audienceCode });

  if (!event) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Event not found' }
    });
  }

  const pitches = await Pitch.find({
    eventId: event._id,
    phase: { $in: ACTIVE_PHASES }
  }).sort({ createdAt: -1 });
  const startupIds = pitches.map((pitch) => pitch.startupId);
  const startups = await Startup.find({ _id: { $in: startupIds } })
    .select('name sector stage metrics ask deckUrl');
  const startupById = new Map(startups.map((startup) => [startup.id, startup]));

  return res.status(200).json({
    success: true,
    data: {
      event: publicEvent(event),
      activePitches: pitches.map((pitch) => publicPitch(pitch, startupById.get(String(pitch.startupId))))
    }
  });
}));

router.get('/', protect, handleAsync(async (req, res) => {
  const events = await Event.find().sort({ createdAt: -1 });
  return res.status(200).json({ success: true, data: events.map(publicEvent) });
}));

router.post('/', protect, authorize('HOST'), validateBody(createEventSchema), handleAsync(async (req, res) => {
  const sharks = await Shark.find().sort({ createdAt: 1, _id: 1 }).limit(5);

  if (sharks.length !== 5) {
    return res.status(409).json({
      success: false,
      error: { code: 'SHARK_PANEL_UNAVAILABLE', message: 'An event requires all five seeded sharks' }
    });
  }

  let audienceCode;
  do {
    audienceCode = crypto.randomBytes(5).toString('hex').toUpperCase();
  } while (await Event.exists({ audienceCode }));

  const event = await Event.create({
    ...req.body,
    hostId: req.user._id,
    audienceCode,
    panel: sharks.map((shark) => ({
      sharkKey: shark.key,
      budgetLeft: shark.defaultBudget
    }))
  });

  return res.status(201).json({ success: true, data: publicEvent(event) });
}));

export default router;
