import { Router } from 'express';
import * as controller from './auditorAdmin.controller.js';
import {
  inviteSchema,
  inviteQuerySchema,
  organizationCreateSchema,
  organizationUpdateSchema,
} from './auditorAdmin.validation.js';
import { validate, validateQuery } from '../../middleware/validate.middleware.js';
import { authenticate, authorize } from '../../middleware/auth.middleware.js';

const router = Router();

// Mounted under /admin. Every route here is administrator-only.
router.use(authenticate, authorize('ADMIN'));

router.post('/auditors/invite', validate(inviteSchema), controller.invite);
router.get('/auditors/invites', validateQuery(inviteQuerySchema), controller.listInvites);
router.post('/auditors/invites/:id/revoke', controller.revokeInvite);

router.get('/auditor-organizations', controller.listOrganizations);
router.post('/auditor-organizations', validate(organizationCreateSchema), controller.createOrganization);
router.patch('/auditor-organizations/:id', validate(organizationUpdateSchema), controller.updateOrganization);

export default router;