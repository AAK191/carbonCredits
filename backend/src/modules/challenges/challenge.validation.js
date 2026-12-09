import { z } from 'zod';
import {
  SECTORS,
  CHALLENGE_CATEGORIES,
  DIFFICULTIES,
} from '../../config/constants.js';

const measurementSchema = z.object({
  key: z
    .string()
    .regex(/^[a-zA-Z][a-zA-Z0-9]*$/, 'Use letters and digits only, starting with a letter'),
  label: z.string().trim().min(2).max(120),
  unit: z.string().trim().min(1).max(30),
  phase: z.enum(['BASELINE', 'CURRENT'], { error: 'Phase must be BASELINE or CURRENT' }),
});

const textList = (min) => z.array(z.string().trim().min(3).max(300)).min(min);

export const challengeSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2,4}-\d{3}$/, 'Code must look like EE-001'),
  title: z.string().trim().min(5).max(160),
  description: z.string().trim().min(20).max(2000),
  objective: z.string().trim().min(10).max(500),
  category: z.enum(CHALLENGE_CATEGORIES, { error: 'Select a valid category' }),
  applicableSectors: z
    .array(z.enum(SECTORS, { error: 'Select valid sectors' }))
    .min(1, 'Select at least one sector'),
  difficulty: z.enum(DIFFICULTIES, { error: 'Select a valid difficulty' }),
  expectedDurationDays: z.number().int().min(1).max(730),
  implementationSteps: textList(1),
  requiredMeasurements: z.array(measurementSchema).default([]),
  requiredDocuments: z.array(z.string().trim().min(2).max(120)).default([]),
  evaluationCriteria: textList(1),
  methodologyRef: z.string().trim().max(200).optional(),
  isActive: z.boolean().default(true),
});

// Admin updates may change any subset of fields.
export const challengeUpdateSchema = challengeSchema.partial();

export const challengeQuerySchema = z.object({
  view: z.enum(['recommended', 'all']).default('all'),
  sector: z.enum(SECTORS).optional(),
  category: z.enum(CHALLENGE_CATEGORIES).optional(),
  difficulty: z.enum(DIFFICULTIES).optional(),
  search: z.string().trim().max(100).optional(),
  includeInactive: z.enum(['true', 'false']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});