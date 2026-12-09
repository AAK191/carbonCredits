import { Router } from 'express';
import * as controller from './evidence.controller.js';
import { authenticate, authorize, requireApproved } from '../../middleware/auth.middleware.js';

const router = Router();

router.get(
  '/:id/download',
  authenticate,
  authorize('COMPANY', 'ADMIN', 'AUDITOR'),
  requireApproved,
  controller.download
);

export default router;