import { Router } from 'express';
import * as controller from './submission.controller.js';
import { saveDraftSchema, uploadEvidenceBodySchema } from './submission.validation.js';
import { validate } from '../../middleware/validate.middleware.js';
import { authenticate, authorize } from '../../middleware/auth.middleware.js';
import { requireCompanyProfile } from '../../middleware/requireCompanyProfile.js';
import { uploadSingleEvidence } from '../evidence/evidence.upload.js';

const router = Router();

// Authentication runs before multer, so unauthenticated requests never reach the upload parser.
router.use(authenticate, authorize('COMPANY'), requireCompanyProfile);

router.get('/assignment/:assignmentId', controller.workspace);
router.put('/assignment/:assignmentId/measurements', validate(saveDraftSchema), controller.saveDraft);
router.post('/assignment/:assignmentId/submit', controller.submit);
router.post(
  '/assignment/:assignmentId/evidence',
  uploadSingleEvidence,
  validate(uploadEvidenceBodySchema),
  controller.uploadEvidence
);

export default router;