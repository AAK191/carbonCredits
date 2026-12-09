import { api } from './api';
import type { ApiResponse } from '../types/auth';
import type { Pagination } from '../types/challenge';
import type { NotificationItem } from '../types/admin';

export const notificationService = {
  list: (params: { page: number; limit: number; unreadOnly: boolean }) =>
    api
      .get<ApiResponse<{ notifications: NotificationItem[]; pagination: Pagination }>>('/notifications', {
        params: { page: params.page, limit: params.limit, unreadOnly: params.unreadOnly ? 'true' : undefined },
      })
      .then((r) => r.data.data),

  markRead: (id: string) => api.patch(`/notifications/${id}/read`),

  markAllRead: () => api.post('/notifications/read-all'),
};