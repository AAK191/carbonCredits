import { Router } from 'express';
import * as controller from './company.controller.js';
import { companyProfileSchema } from './company.validation.js';
import { validate } from '../../middleware/validate.middleware.js';
import { authenticate, authorize } from '../../middleware/auth.middleware.js';

const router = Router();

router.get('/me', authenticate, authorize('COMPANY'), controller.getMine);
router.put(
  '/me',
  authenticate,
  authorize('COMPANY'),
  validate(companyProfileSchema),
  controller.upsertMine
);

export default router;