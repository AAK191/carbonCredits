import { Router } from 'express';
import * as controller from './auth.controller.js';
import * as schemas from './auth.validation.js';
import { validate } from '../../middleware/validate.middleware.js';
import { authenticate } from '../../middleware/auth.middleware.js';
import { authLimiter } from '../../middleware/rateLimit.js';

const router = Router();

router.post('/register', authLimiter, validate(schemas.registerSchema), controller.register);
router.post('/login', authLimiter, validate(schemas.loginSchema), controller.login);
router.post(
  '/accept-auditor-invite',
  authLimiter,
  validate(schemas.acceptAuditorInviteSchema),
  controller.acceptAuditorInvite
);

// Read-only status check. Uses only the global /api limiter so the admin page can poll it.
router.get('/auditor-invite-info', controller.previewAuditorInvite);

router.post('/logout', authenticate, controller.logout);
router.get('/me', authenticate, controller.me);
router.patch('/me', authenticate, validate(schemas.updateProfileSchema), controller.updateMe);

export default router;