import { z } from 'zod';
import { MVP_STANDARDS } from '../../config/constants.js';
import { objectIdSchema } from '../../utils/objectId.js';

const accreditationId = z
  .string()
  .trim()
  .min(3, 'Enter the accreditation ID')
  .max(60)
  .regex(/^[A-Za-z0-9][A-Za-z0-9\-/]*$/, 'Use letters, digits, hyphens or slashes');

const domain = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^@?[a-z0-9-]+(\.[a-z0-9-]+)+$/, 'Enter a domain such as @veera.org');

export const inviteSchema = z
  .object({
    email: z.string().trim().toLowerCase().email('Enter a valid email address'),
    name: z.string().trim().min(2, 'Enter the auditor name').max(120),
    accreditationId,
    organizationId: objectIdSchema,
  })
  .strict();

export const inviteQuerySchema = z.object({
  status: z.enum(['PENDING', 'ACCEPTED', 'REVOKED', 'EXPIRED']).default('PENDING'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const organizationCreateSchema = z
  .object({
    name: z.string().trim().min(3, 'Enter the organization name').max(160),
    allowedDomains: z.array(domain).min(1, 'Add at least one domain').max(10),
    contractReferenceId: z.string().trim().min(3, 'Enter the contract reference').max(80),
    contractExpiresAt: z.coerce
      .date()
      .refine((d) => d > new Date(), 'The contract end date must be in the future'),
    accreditedStandards: z
      .array(z.enum(MVP_STANDARDS, { error: 'Unknown standard' }))
      .min(1, 'Select at least one accredited standard'),
  })
  .strict();

export const organizationUpdateSchema = z
  .object({
    allowedDomains: z.array(domain).min(1).max(10).optional(),
    contractReferenceId: z.string().trim().min(3).max(80).optional(),
    contractExpiresAt: z.coerce.date().optional(),
    accreditedStandards: z.array(z.enum(MVP_STANDARDS)).min(1).optional(),
    isActive: z.boolean().optional(),
    reason: z.string().trim().min(5, 'Give a reason (at least 5 characters)').max(300).optional(),
  })
  .strict()
  .refine((d) => d.isActive !== false || Boolean(d.reason), {
    message: 'Give a reason when suspending an organization',
    path: ['reason'],
  });