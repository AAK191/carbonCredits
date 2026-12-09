import { z } from 'zod';
import { REVIEW_DECISIONS, REVIEW_CHECKLIST_KEYS } from '../../config/constants.js';

const checklistShape = Object.fromEntries(REVIEW_CHECKLIST_KEYS.map((key) => [key, z.boolean()]));

// Unknown keys are stripped, so the client cannot write fields such as "integritySnapshot".
export const decisionSchema = z.object({
  decision: z.enum(REVIEW_DECISIONS, { error: 'Select a decision' }),
  comment: z
    .string()
    .trim()
    .min(10, 'Add a comment explaining the decision (at least 10 characters)')
    .max(2000),
  checklist: z.object(checklistShape),
});