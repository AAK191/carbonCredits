import { Router } from 'express';
import { z } from 'zod';
import { EMISSION_FACTOR_KEYS } from '../../config/constants.js';
import { authenticate, authorize } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import { createEmissionFactor, listEmissionFactors } from './calculation.service.js';

const factorSchema = z.object({
  key: z.enum(EMISSION_FACTOR_KEYS, { error: 'Unknown emission factor key' }),
  value: z.number().positive('Factor must be greater than zero'),
  source: z.string().trim().min(5, 'Enter the source citation').max(300),
  validFrom: z.coerce.date(),
  validTo: z.coerce.date().optional(),
});

const router = Router();

router.get(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    const factors = await listEmissionFactors();
    sendSuccess(res, 200, 'Emission factors retrieved', { factors });
  })
);

router.post(
  '/',
  authenticate,
  authorize('ADMIN'),
  validate(factorSchema),
  asyncHandler(async (req, res) => {
    const factor = await createEmissionFactor(req.user, req.body);
    sendSuccess(res, 201, 'Emission factor recorded', { factor });
  })
);

export default router;