import { z } from 'zod';

// Exported so the invitation activation schema uses the same rules.
export const password = z
  .string()
  .min(10, 'Password must be at least 10 characters')
  .max(128, 'Password must be at most 128 characters')
  .regex(/[A-Za-z]/, 'Password must contain a letter')
  .regex(/\d/, 'Password must contain a number');

// Auditors cannot self-register. They are invited by an administrator.
export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(120),
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password,
  role: z.enum(['COMPANY', 'BUYER'], {
    error: 'Choose COMPANY or BUYER. Auditor accounts are issued by invitation only.',
  }),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
});

export const acceptAuditorInviteSchema = z
  .object({
    token: z.string().min(20, 'The invitation link is incomplete').max(200),
    password,
  })
  .strict();