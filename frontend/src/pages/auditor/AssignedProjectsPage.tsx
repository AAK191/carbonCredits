import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { auditorService } from '../../services/auditorService';
import { useQuery } from '../../hooks/useQuery';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination as PaginationControl } from '../../components/common/Pagination';
import { formatDate } from '../../utils/format';

export function ReviewStatusBadge({ status }: { status?: string }) {
  const label = (status ?? 'PENDING').replace(/_/g, ' ');
  return <Badge>{label}</Badge>;
}

interface AssignedProjectItem {
  _id: string;
  submission?: { _id?: string };
  submissionId?: string;
  challenge?: { title?: string };
  projectName?: string;
  company?: { companyName?: string };
  reviewStatus?: string;
  updatedAt?: string;
  startedAt?: string;
}

const TABS = ['all', 'pending', 'completed'] as const;
type AssignmentTab = (typeof TABS)[number];

export default function AssignedProjectsPage() {
  const [tab, setTab] = useState<AssignmentTab>('all');
  const [page, setPage] = useState(1);

  const { data, loading } = useQuery(
    () => auditorService.assignments({ status: tab, page, limit: 10 }),
    [tab, page],
    (message) => toast.error(message)
  );

  const rawAssignments = (data as { assignments?: AssignedProjectItem[] } | null)?.assignments;
  const items: AssignedProjectItem[] | null = rawAssignments ?? null;
  const pagination = data?.pagination ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Assigned Projects</h1>
          <p className="text-sm text-slate-500">Review submissions assigned to you for verification.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setTab(t);
                setPage(1);
              }}
              className={`rounded-xl px-3.5 py-2 text-sm font-medium ${
                tab === t
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-700'
              }`}
            >
              {t === 'all' ? 'All' : t}
            </button>
          ))}
        </div>
      </div>

      {loading && !items && <div className="h-48 animate-pulse rounded-2xl bg-slate-200/60" />}
      {items && items.length === 0 && <EmptyState title="No assigned projects in this view" />}

      {items && items.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">Project</th>
                <th className="px-5 py-3 font-medium">Company</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => {
                const submissionId = item.submission?._id ?? item.submissionId ?? item._id;
                const dateValue = item.updatedAt ?? item.startedAt;
                return (
                  <tr key={item._id}>
                    <td className="px-5 py-3 font-medium">
                      <Link
                        to={`/auditor/reviews/${submissionId}`}
                        className="text-slate-900 hover:underline"
                      >
                        {item.challenge?.title ?? item.projectName ?? item._id}
                      </Link>
                    </td>
                    <td className="px-5 py-3 text-slate-600">{item.company?.companyName ?? '—'}</td>
                    <td className="px-5 py-3">
                      <ReviewStatusBadge status={item.reviewStatus} />
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      {dateValue ? formatDate(dateValue) : '—'}
                    </td>
                  </tr>
                );
              })}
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