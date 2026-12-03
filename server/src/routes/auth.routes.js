import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import User from '../models/User.js';
import { validateBody } from '../middlewares/validate.middleware.js';

const router = Router();

const registerSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(254),
  password: z.string().min(6).max(128),
  role: z.enum(['FOUNDER', 'HOST']).default('FOUNDER')
});

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(128)
});

const sendToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured');
  }
  const token = jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      teamMembers: user.teamMembers
    }
  };
};

const handleAsync = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

router.post('/register', validateBody(registerSchema), handleAsync(async (req, res) => {
  const email = req.body.email.toLowerCase();
  const existingUser = await User.exists({ email });

  if (existingUser) {
    return res.status(409).json({
      success: false,
      error: { code: 'CONFLICT', message: 'An account with this email already exists' }
    });
  }

  const passwordHash = await bcrypt.hash(req.body.password, 12);
  const user = await User.create({
    name: req.body.name,
    email,
    passwordHash,
    role: req.body.role
  });

  return res.status(201).json({ success: true, data: sendToken(user) });
}));

router.post('/login', validateBody(loginSchema), handleAsync(async (req, res) => {
  const user = await User.findOne({ email: req.body.email.toLowerCase() }).select('+passwordHash');
  const validPassword = user && await bcrypt.compare(req.body.password, user.passwordHash);

  if (!validPassword) {
    return res.status(401).json({
      success: false,
      error: { code: 'UNAUTHENTICATED', message: 'Email or password is incorrect' }
    });
  }

  return res.status(200).json({ success: true, data: sendToken(user) });
}));

export default router;
