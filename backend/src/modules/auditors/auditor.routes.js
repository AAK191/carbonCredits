import { Router } from 'express';
import * as controller from './auditor.controller.js';
import { auditorProfileSchema, auditorAssignmentQuerySchema } from './auditor.validation.js';
import { validate, validateQuery } from '../../middleware/validate.middleware.js';
import { authenticate, authorize, requireApproved } from '../../middleware/auth.middleware.js';

const router = Router();

// Pending auditors can complete their profile but cannot see work.
const requireAuditor = [authenticate, authorize('AUDITOR')];
const requireApprovedAuditor = [...requireAuditor, requireApproved];

router.get('/me', ...requireAuditor, controller.getMe);
router.put('/me', ...requireAuditor, validate(auditorProfileSchema), controller.saveMe);
router.get('/dashboard', ...requireApprovedAuditor, controller.dashboard);
router.get(
  '/assignments',
  ...requireApprovedAuditor,
  validateQuery(auditorAssignmentQuerySchema),
  controller.assignments
);

export default router;