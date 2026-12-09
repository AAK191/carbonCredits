import { Router } from 'express';
import * as controller from './challenge.controller.js';
import {
  challengeSchema,
  challengeUpdateSchema,
  challengeQuerySchema,
} from './challenge.validation.js';
import { validate, validateQuery } from '../../middleware/validate.middleware.js';
import { authenticate, authorize } from '../../middleware/auth.middleware.js';

const router = Router();

router.get('/', authenticate, validateQuery(challengeQuerySchema), controller.list);
router.get('/:id', authenticate, controller.getOne);

// Challenge management is restricted to administrators.
router.post('/', authenticate, authorize('ADMIN'), validate(challengeSchema), controller.create);
router.patch(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  validate(challengeUpdateSchema),
  controller.update
);

export default router;