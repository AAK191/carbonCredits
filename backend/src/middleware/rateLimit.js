import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

const message = (text) => ({ success: false, message: text });
const skipInTests = () => env.NODE_ENV === 'test';

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: skipInTests,
  message: message('Too many requests. Please slow down.'),
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: skipInTests,
  message: message('Too many authentication attempts. Try again in 15 minutes.'),
});