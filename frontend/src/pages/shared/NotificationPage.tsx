import { useState } from 'react';
import toast from 'react-hot-toast';
import { notificationService } from '../../services/notificationService';
import { getErrorMessage } from '../../services/api';
import { useQuery } from '../../hooks/useQuery';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination as PaginationControl } from '../../components/common/Pagination';
import { formatDate } from '../../utils/format';

interface NotificationRow {
  _id: string;
  title?: string;
  message?: string;
  read?: boolean;
  isRead?: boolean;
  createdAt: string;
}

export default function NotificationPage() {
  const [page, setPage] = useState(1);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [refresh, setRefresh] = useState(0);

  const { data, loading } = useQuery(
    () =>
      notificationService.list({
        page,
        limit: 10,
        unreadOnly,
      }),
    [page, unreadOnly, refresh],
    (message) => toast.error(message)
  );

  const items: NotificationRow[] | null = data?.notifications ?? null;
  const pagination = data?.pagination ?? null;

  const triggerRefresh = () => setRefresh((n) => n + 1);

  const handleMarkRead = async (id: string) => {
    try {
      await notificationService.markRead(id);
      triggerRefresh();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error));
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllRead();
      triggerRefresh();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Notifications</h1>
          <p className="text-sm text-slate-500">Updates on reviews, credit allocations, and account activity.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={unreadOnly}
              onChange={(e) => {
                setUnreadOnly(e.target.checked);
                setPage(1);
              }}
              className="rounded border-slate-300"
            />
            Unread only
          </label>
          <Button onClick={handleMarkAllRead}>Mark all read</Button>
          <Button onClick={triggerRefresh}>Refresh</Button>
        </div>
      </div>

      {loading && !items && <div className="h-48 animate-pulse rounded-2xl bg-slate-200/60" />}
      {items && items.length === 0 && <EmptyState title="No notifications found" />}

      {items && items.length > 0 && (
        <div className="space-y-3">
          {items.map((item) => {
            const isUnread = !(item.read ?? item.isRead);
            return (
              <div
                key={item._id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{item.title ?? item.message}</span>
                    {isUnread && <Badge tone="emerald">Unread</Badge>}
                  </div>
                  {item.title && item.message && (
                    <p className="text-sm text-slate-600">{item.message}</p>
                  )}
                  <p className="text-xs text-slate-400">{formatDate(item.createdAt)}</p>
                </div>
                {isUnread && <Button onClick={() => handleMarkRead(item._id)}>Mark read</Button>}
              </div>
            );
          })}
        </div>
      )}

      {pagination && (
        <PaginationControl page={pagination.page} totalPages={pagination.totalPages} onChange={setPage} />
      )}
    </div>
  );
}