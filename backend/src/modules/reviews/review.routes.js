import { Router } from 'express';
import * as controller from './review.controller.js';
import { decisionSchema } from './review.validation.js';
import { validate } from '../../middleware/validate.middleware.js';
import { authenticate, authorize, requireApproved } from '../../middleware/auth.middleware.js';

const router = Router();

const requireApprovedAuditor = [authenticate, authorize('AUDITOR'), requireApproved];

router.get('/submissions/:submissionId', ...requireApprovedAuditor, controller.detail);
router.post('/submissions/:submissionId/start', ...requireApprovedAuditor, controller.start);
router.post(
  '/submissions/:submissionId/evidence/:evidenceId/verify',
  ...requireApprovedAuditor,
  controller.verify
);
router.post(
  '/submissions/:submissionId/decision',
  ...requireApprovedAuditor,
  validate(decisionSchema),
  controller.decide
);

export default router;