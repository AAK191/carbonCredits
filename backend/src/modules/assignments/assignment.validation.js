import { z } from 'zod';
import { ASSIGNMENT_STATUSES } from '../../config/constants.js';
import { objectIdSchema } from '../../utils/objectId.js';
import { TARGET_STANDARDS } from '../../config/constants.js';
import { MVP_STANDARDS } from '../../config/constants.js';

export const setStandardSchema = z
  .object({
    standard: z.enum(['UNDECIDED', ...MVP_STANDARDS], { error: 'Select a supported standard' }),
  })
  .strict();


export const startAssignmentSchema = z.object({
  challengeId: objectIdSchema,
});

export const assignmentQuerySchema = z.object({
  status: z.enum(ASSIGNMENT_STATUSES).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});