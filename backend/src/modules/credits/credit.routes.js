import { Router } from 'express';
import * as controller from './credit.controller.js';
import { assessmentSchema, allocationSchema, eligibleQuerySchema } from './credit.validation.js';
import { validate, validateQuery } from '../../middleware/validate.middleware.js';
import { authenticate, authorize } from '../../middleware/auth.middleware.js';

const router = Router();

// Admins control eligibility and allocation. Companies can only read their own allocations.
router.get('/eligible', authenticate, authorize('ADMIN'), validateQuery(eligibleQuerySchema), controller.eligibleQueue);
router.post('/assessments', authenticate, authorize('ADMIN'), validate(assessmentSchema), controller.assess);
router.post('/allocations', authenticate, authorize('ADMIN'), validate(allocationSchema), controller.allocate);
router.get('/allocations', authenticate, authorize('ADMIN'), controller.allAllocations);

router.get('/me', authenticate, authorize('COMPANY'), controller.myAllocations);

export default router;