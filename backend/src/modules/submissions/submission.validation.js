import { z } from 'zod';

const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the format YYYY-MM-DD')
  .refine((value) => !Number.isNaN(Date.parse(value)), 'Enter a valid date');

export const measurementEntrySchema = z
  .object({
    key: z.string().min(1).max(60),
    phase: z.enum(['BASELINE', 'CURRENT']),
    value: z.number().nonnegative('Value cannot be negative').optional(),
    periodStart: dateString.optional(),
    periodEnd: dateString.optional(),
  })
  .refine((e) => !(e.periodStart && e.periodEnd) || e.periodStart <= e.periodEnd, {
    message: 'Period start must be on or before period end',
    path: ['periodEnd'],
  });

export const saveDraftSchema = z.object({
  measurements: z.array(measurementEntrySchema).max(100),
});

export const uploadEvidenceBodySchema = z.object({
  documentType: z.string().trim().min(2, 'Select a document type').max(200),
});