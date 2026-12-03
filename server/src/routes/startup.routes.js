import { Router } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import { z } from 'zod';
import Startup from '../models/Startup.js';
import { protect, authorize } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';

const router = Router();
const uploadDirectory = fileURLToPath(new URL('../../uploads/decks/', import.meta.url));
const MAX_DECK_SIZE = 15 * 1024 * 1024;
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_DECK_SIZE, files: 1 },
  fileFilter: (req, file, callback) => {
    if (file.mimetype !== 'application/pdf') {
      const error = new Error('Only PDF pitch decks are allowed');
      error.status = 400;
      error.code = 'INVALID_FILE_TYPE';
      return callback(error);
    }
    return callback(null, true);
  }
});

const metricsSchema = z.object({
  monthlyRevenue: z.number().min(0),
  grossMarginPct: z.number().min(0).max(100),
  users: z.number().int().min(0),
  growthPct: z.number().min(0),
  cac: z.number().min(0),
  ltv: z.number().min(0)
});

const createStartupSchema = z.object({
  name: z.string().trim().min(1).max(120),
  sector: z.string().trim().min(1).max(100),
  stage: z.string().trim().min(1).max(100),
  metrics: metricsSchema,
  ask: z.object({
    amount: z.number().positive(),
    equityPct: z.number().gt(0).max(49)
  })
});

const handleAsync = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

router.use(protect, authorize('FOUNDER'));

router.post('/', validateBody(createStartupSchema), handleAsync(async (req, res) => {
  const startup = await Startup.create({
    ...req.body,
    ownerId: req.user._id
  });
  return res.status(201).json({ success: true, data: startup });
}));

router.get('/', handleAsync(async (req, res) => {
  const page = Number.parseInt(req.query.page, 10) || 1;
  const limit = Number.parseInt(req.query.limit, 10) || 20;

  if (page < 1 || limit < 1 || limit > 100) {
    return res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: 'page must be positive and limit must be between 1 and 100' }
    });
  }

  const query = { ownerId: req.user._id };
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

  if (search) {
    const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    query.$or = [
      { name: { $regex: escapedSearch, $options: 'i' } },
      { sector: { $regex: escapedSearch, $options: 'i' } }
    ];
  }

  const [startups, total] = await Promise.all([
    Startup.find(query).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Startup.countDocuments(query)
  ]);

  return res.status(200).json({
    success: true,
    data: { startups, pagination: { page, limit, total, pages: Math.ceil(total / limit) } }
  });
}));

router.post('/:id/deck', upload.single('deck'), handleAsync(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: 'A PDF deck file is required' }
    });
  }

  if (!/^[a-f\d]{24}$/i.test(req.params.id)) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Startup not found' }
    });
  }

  const startup = await Startup.findOne({ _id: req.params.id, ownerId: req.user._id });
  if (!startup) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Startup not found' }
    });
  }

  await fs.mkdir(uploadDirectory, { recursive: true });
  const filename = `${crypto.randomUUID()}.pdf`;
  await fs.writeFile(path.join(uploadDirectory, filename), req.file.buffer, { flag: 'wx' });
  startup.deckUrl = `/uploads/decks/${filename}`;
  await startup.save();

  return res.status(200).json({
    success: true,
    data: { startup, deckUrl: startup.deckUrl },
    message: 'Pitch deck uploaded successfully'
  });
}));

export default router;
