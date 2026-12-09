import { useState } from 'react';
import toast from 'react-hot-toast';
import { adminService } from '../../services/adminService';
import { useQuery } from '../../hooks/useQuery';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination as PaginationControl } from '../../components/common/Pagination';
import { formatDate } from '../../utils/format';

const STATUSES = ['', 'IN_PROGRESS', 'SUBMITTED', 'UNDER_REVIEW', 'COMPLETED'];

export default function AdminAssignmentsPage() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const { data, loading } = useQuery(
    () => adminService.assignments({ page, limit: 15, status: status || undefined }),
    [page, status],
    (message) => toast.error(message)
  );

  const assignments = data?.assignments ?? null;
  const pagination = data?.pagination ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Challenge Assignments</h1>
          <p className="text-sm text-slate-500">Track active and completed company challenge assignments.</p>
        </div>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
        >
          {STATUSES.map((s) => (
            <option key={s || 'ALL'} value={s}>
              {s ? s.replace('_', ' ').toLowerCase() : 'All statuses'}
            </option>
          ))}
        </select>
      </div>

      {loading && !assignments && <div className="h-48 animate-pulse rounded-2xl bg-slate-200/60" />}
      {assignments && assignments.length === 0 && <EmptyState title="No assignments found" />}

      {assignments && assignments.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">Company</th>
                <th className="px-5 py-3 font-medium">Challenge</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Started</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {assignments.map((item) => (
                <tr key={item._id}>
                  <td className="px-5 py-3 font-medium">{item.company?.companyName ?? '—'}</td>
                  <td className="px-5 py-3 text-slate-700">{item.challenge?.title ?? '—'}</td>
                  <td className="px-5 py-3">
                    <Badge>{item.status}</Badge>
                  </td>
                  <td className="px-5 py-3 text-slate-600">{formatDate(item.startedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pagination && (
        <PaginationControl page={pagination.page} totalPages={pagination.totalPages} onChange={setPage} />
      )}
    </div>
  );
}