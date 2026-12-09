import { z } from 'zod';

export const assessmentSchema = z
  .object({
    assignmentId: z.string().regex(/^[a-fA-F0-9]{24}$/, 'Invalid assignment identifier'),
    eligible: z.boolean(),
    reason: z.string().trim().min(10, 'Explain the eligibility decision (at least 10 characters)').max(1000),
  })
  .strict();

// Only "simulatedQuantity" can be supplied. Any attempt to set issuance flags is rejected by .strict().
export const allocationSchema = z
  .object({
    assessmentId: z.string().regex(/^[a-fA-F0-9]{24}$/, 'Invalid assessment identifier'),
    simulatedQuantity: z
      .number({ error: 'Enter a quantity' })
      .positive('Quantity must be greater than zero')
      .max(1000000000),
  })
  .strict();

export const eligibleQuerySchema = z.object({
  status: z.enum(['unassessed', 'eligible', 'not_eligible', 'all']).default('unassessed'),
});