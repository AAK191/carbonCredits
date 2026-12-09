import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../../middleware/auth.middleware.js';
import { validateQuery } from '../../middleware/validate.middleware.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as service from './notification.service.js';

const listQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  unreadOnly: z.enum(['true', 'false']).optional(),
});

const router = Router();

// Every signed-in role has an inbox. Each query is scoped to req.user.
router.use(authenticate);

router.get(
  '/',
  validateQuery(listQuery),
  asyncHandler(async (req, res) => {
    const data = await service.listNotifications(req.user._id, {
      page: req.validatedQuery.page,
      limit: req.validatedQuery.limit,
      unreadOnly: req.validatedQuery.unreadOnly === 'true',
    });
    sendSuccess(res, 200, 'Notifications retrieved', data);
  })
);

router.get(
  '/unread-count',
  asyncHandler(async (req, res) => {
    const count = await service.unreadCount(req.user._id);
    sendSuccess(res, 200, 'Unread count retrieved', { count });
  })
);

router.post(
  '/read-all',
  asyncHandler(async (req, res) => {
    const updated = await service.markAllRead(req.user._id);
    sendSuccess(res, 200, 'Notifications marked as read', { updated });
  })
);

router.patch(
  '/:id/read',
  asyncHandler(async (req, res) => {
    const notification = await service.markRead(req.user._id, req.params.id);
    sendSuccess(res, 200, 'Notification marked as read', { notification });
  })
);

export default router;