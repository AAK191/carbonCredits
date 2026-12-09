import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { assignmentService } from '../../services/assignmentService';
import { getErrorMessage } from '../../services/api';
import type { Assignment, AssignmentStatus, Pagination } from '../../types/challenge';
import { AssignmentStatusBadge } from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination as PaginationControl } from '../../components/common/Pagination';
import { formatDate } from '../../utils/format';

const PAGE_SIZE = 10;

const STATUS_TABS: { value: AssignmentStatus | ''; label: string }[] = [
  { value: '', label: 'All' },
  { value: 'IN_PROGRESS', label: 'In progress' },
  { value: 'SUBMITTED', label: 'Submitted' },
  { value: 'CHANGES_REQUESTED', label: 'Changes requested' },
  { value: 'UNCLEAR', label: 'Unclear' },
  { value: 'CLEARED', label: 'Cleared' },
  { value: 'REJECTED', label: 'Rejected' },
];

export default function MyChallengesPage() {
  const [status, setStatus] = useState<AssignmentStatus | ''>('');
  const [page, setPage] = useState(1);
  const [assignments, setAssignments] = useState<Assignment[] | null>(null);
  const [pagination, setPagination] = useState<Pagination | null>(null);

  useEffect(() => {
    let active = true;
    assignmentService
      .list({ status: status || undefined, page, limit: PAGE_SIZE })
      .then((result) => {
        if (!active) return;
        setAssignments(result.assignments);
        setPagination(result.pagination);
      })
      .catch((error) => toast.error(getErrorMessage(error)));
    return () => {
      active = false;
    };
  }, [status, page]);

  const changeStatus = (value: AssignmentStatus | '') => {
    setAssignments(null);
    setStatus(value);
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">My Challenges</h1>
        <p className="text-sm text-slate-500">
          Open a challenge to enter measurements, upload evidence, and submit it for review.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.label}
            onClick={() => changeStatus(tab.value)}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
              status === tab.value
                ? 'bg-brand-forest text-white'
                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {!assignments && <div className="h-48 animate-pulse rounded-2xl bg-slate-200/60" />}

      {assignments && assignments.length === 0 && (
        <EmptyState title="No challenges here yet">
          <Link to="/company/recommended" className="font-semibold text-brand-emerald hover:underline">
            Browse recommended challenges
          </Link>
        </EmptyState>
      )}

      {assignments && assignments.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">Challenge</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Started</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {assignments.map((a) => (
                <tr key={a._id} className="hover:bg-slate-50/60">
                  <td className="px-5 py-4">
                    <Link
                      to={`/company/my-challenges/${a._id}`}
                      className="font-medium text-brand-ink hover:text-brand-forest hover:underline"
                    >
                      {a.challenge.title}
                    </Link>
                    <p className="text-xs text-slate-500">{a.challenge.code}</p>
                  </td>
                  <td className="px-5 py-4">
                    <AssignmentStatusBadge status={a.status} />
                  </td>
                  <td className="px-5 py-4 text-slate-600">{formatDate(a.startedAt)}</td>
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