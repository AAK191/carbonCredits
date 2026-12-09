import { Router } from 'express';
import * as controller from './assignment.controller.js';
import { startAssignmentSchema, assignmentQuerySchema } from './assignment.validation.js';
import { validate, validateQuery } from '../../middleware/validate.middleware.js';
import { authenticate, authorize } from '../../middleware/auth.middleware.js';
import { requireCompanyProfile } from '../../middleware/requireCompanyProfile.js';
import { setStandardSchema } from './assignment.validation.js';


const router = Router();

// Every assignment route is company-only and requires a completed profile.
router.use(authenticate, authorize('COMPANY'), requireCompanyProfile);

router.post('/', validate(startAssignmentSchema), controller.start);
router.get('/me', validateQuery(assignmentQuerySchema), controller.list);
router.get('/me/summary', controller.summary);
router.get('/:id', controller.getOne);
router.post('/:id/withdraw', controller.withdraw);
router.patch('/:id/standard', validate(setStandardSchema), controller.setStandard);

export default router;