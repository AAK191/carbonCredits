import { z } from 'zod';
import {
  SECTORS,
  CHALLENGE_CATEGORIES,
  ORGANIZATION_TYPES,
} from '../../config/constants.js';
import { objectIdSchema } from '../../utils/objectId.js';

// Accepts at most four decimal places, matching the storage unit.
const quantityField = z
  .number({ error: 'Enter a quantity' })
  .positive('Quantity must be greater than zero')
  .max(1000000000)
  .refine((q) => Math.abs(Math.round(q * 10000) - q * 10000) < 1e-6, 'Use at most 4 decimal places');

export const createListingSchema = z
  .object({
    allocationId: objectIdSchema,
    projectName: z.string().trim().min(3, 'Enter a project name').max(160),
    indicativePricePerUnit: z
      .number({ error: 'Enter a demonstration price' })
      .positive('Price must be greater than zero')
      .max(1000000),
  })
  .strict();

export const updateListingSchema = z
  .object({
    status: z.enum(['ACTIVE', 'PAUSED', 'WITHDRAWN']).optional(),
    indicativePricePerUnit: z.number().positive().max(1000000).optional(),
  })
  .strict()
  .refine((d) => d.status !== undefined || d.indicativePricePerUnit !== undefined, {
    message: 'Provide a status or a price to update',
  });

export const browseQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  sector: z.enum(SECTORS).optional(),
  state: z.string().trim().max(80).optional(),
  category: z.enum(CHALLENGE_CATEGORIES).optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
  minQuantity: z.coerce.number().nonnegative().optional(),
  sort: z.enum(['newest', 'price_asc', 'price_desc', 'quantity_desc']).default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export const purchaseSchema = z.object({ quantity: quantityField }).strict();

export const pagingQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const buyerProfileSchema = z.object({
  organization: z.string().trim().min(2, 'Enter your organization name').max(160),
  organizationType: z.enum(ORGANIZATION_TYPES, { error: 'Select an organization type' }),
  location: z.string().trim().min(2, 'Enter your location').max(120),
  contactPerson: z.string().trim().min(2, 'Enter a contact person').max(120),
});