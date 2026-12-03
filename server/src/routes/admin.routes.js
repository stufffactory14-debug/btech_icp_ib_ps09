import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import Pitch from '../models/Pitch.js';
import Shark from '../models/Shark.js';
import { protect, authorize } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';

const router = Router();

const updateSharkSchema = z.object({
  personaPrompt: z.string().trim().min(1).max(5000),
  sectors: z.array(z.string().trim().min(1).max(100)).max(50),
  riskAppetite: z.number().int().min(1).max(5),
  valuationDiscipline: z.number().int().min(1).max(5),
  defaultBudget: z.number().min(0),
  tone: z.string().trim().min(1).max(100)
}).partial().strict().refine((value) => Object.keys(value).length > 0, {
  message: 'At least one supported shark field is required'
});

const handleAsync = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

router.use(protect, authorize('ADMIN'));

router.get('/sharks', handleAsync(async (req, res) => {
  const sharks = await Shark.find().sort({ createdAt: 1, _id: 1 });
  return res.status(200).json({ success: true, data: sharks });
}));

router.put('/sharks/:id', validateBody(updateSharkSchema), handleAsync(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Shark not found' }
    });
  }

  const shark = await Shark.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  });

  if (!shark) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Shark not found' }
    });
  }

  return res.status(200).json({ success: true, data: shark });
}));

router.get('/costs', handleAsync(async (req, res) => {
  const [totals] = await Pitch.aggregate([
    {
      $group: {
        _id: null,
        totalTokens: { $sum: '$tokens' },
        totalCostPaise: { $sum: '$costPaise' },
        pitchCount: { $sum: 1 }
      }
    }
  ]);

  return res.status(200).json({
    success: true,
    data: {
      totalTokens: totals?.totalTokens || 0,
      totalCostPaise: totals?.totalCostPaise || 0,
      pitchCount: totals?.pitchCount || 0
    }
  });
}));

export default router;
