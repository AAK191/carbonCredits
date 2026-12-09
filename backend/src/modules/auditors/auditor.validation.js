import { z } from 'zod';

export const auditorProfileSchema = z
  .object({
    specializations: z
      .array(z.string().trim().min(2, 'Each specialization needs at least 2 characters').max(80))
      .min(1, 'Add at least one specialization')
      .max(12),
    yearsOfExperience: z.number().int().min(0).max(60),
    location: z.string().trim().min(2, 'Enter your location').max(120),
  })
  .strict();

export const auditorAssignmentQuerySchema = z.object({
  status: z.enum(['all', 'pending', 'completed']).default('all'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});