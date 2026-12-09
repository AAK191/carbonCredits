import { Router } from 'express';
import { z } from 'zod';
import { authenticate, authorize } from '../../middleware/auth.middleware.js';
import { validateQuery } from '../../middleware/validate.middleware.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import { getHead, listEvents, verifyChain } from './audit.service.js';

const eventQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  entityType: z
  .enum([
    'USER',
    'ASSIGNMENT',
    'SUBMISSION',
    'EVIDENCE',
    'LISTING',
    'TRANSACTION',
    'CHALLENGE',
    'EMISSION_FACTOR',
  ])
  .optional(),
});

const router = Router();

// Audit records are restricted to administrators.
router.use(authenticate, authorize('ADMIN'));

router.get(
  '/events',
  validateQuery(eventQuerySchema),
  asyncHandler(async (req, res) => {
    const data = await listEvents(req.validatedQuery);
    sendSuccess(res, 200, 'Audit events retrieved', data);
  })
);

router.get(
  '/verify',
  asyncHandler(async (req, res) => {
    const result = await verifyChain();
    sendSuccess(
      res,
      200,
      result.valid ? 'Audit chain is intact' : 'Audit chain verification failed',
      { result }
    );
  })
);

// Copy this hash somewhere outside the database, such as a printed report or a
// separate repository. If the whole database is rewritten, the copied hash will no longer match.
router.get(
  '/head',
  asyncHandler(async (req, res) => {
    const head = await getHead();
    sendSuccess(res, 200, 'Chain head retrieved', { head });
  })
);

export default router;