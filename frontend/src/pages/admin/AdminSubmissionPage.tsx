import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { adminService } from '../../services/adminService';
import { useQuery } from '../../hooks/useQuery';
import { AssignmentStatusBadge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination as PaginationControl } from '../../components/common/Pagination';
import { AssignAuditorDialog } from '../../components/admin/AssignAuditorDialog';
import { SECTOR_LABELS } from '../../utils/labels';
import { TARGET_STANDARD_LABELS } from '../../utils/lifecycle';
import { formatDate } from '../../utils/format';

const TABS = [
  { value: 'awaiting', label: 'Awaiting assignment' },
  { value: 'in_review', label: 'With VVB' },
  { value: 'decided', label: 'Decided' },
  { value: 'all', label: 'All' },
] as const;
type StateValue = (typeof TABS)[number]['value'];

export default function AdminSubmissionPage() {
  const [searchParams] = useSearchParams();
  const fromUrl = searchParams.get('state');
  const [state, setState] = useState<StateValue>(
    TABS.some((t) => t.value === fromUrl) ? (fromUrl as StateValue) : 'awaiting'
  );
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [dialogFor, setDialogFor] = useState<string | null>(null);

  const { data, loading, error } = useQuery(
    () => adminService.submissions({ state, page, limit: 10 }),
    [state, page, refresh],
    (message) => toast.error(message)
  );

  const rows = data?.submissions ?? null;
  const pagination = data?.pagination ?? null;

  const changeTab = (value: StateValue) => {
    setState(value);
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Submission Monitoring</h1>
        <p className="text-sm text-slate-500">
          Submitted evidence packages move from assignment to an independent VVB. Only auditors that meet every
          rule for a project are offered.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => changeTab(tab.value)}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
              state === tab.value
                ? 'bg-brand-forest text-white'
                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading && !rows && <div className="h-48 animate-pulse rounded-2xl bg-slate-200/60" />}
      {error && <p className="text-sm text-red-600">{error}</p>}
      {rows && rows.length === 0 && <EmptyState title="Nothing in this stage" />}

      {rows && rows.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">Company</th>
                <th className="px-5 py-3 font-medium">Challenge</th>
                <th className="px-5 py-3 font-medium">Target standard</th>
                <th className="px-5 py-3 font-medium">Submitted</th>
                <th className="px-5 py-3 font-medium">Assigned VVB</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((s) => {
                const standard = s.assignment.targetStandard ?? 'UNDECIDED';
                return (
                  <tr key={s._id}>
                    <td className="px-5 py-4">
                      <p className="font-medium">{s.company.companyName}</p>
                      <p className="text-xs text-slate-500">{SECTOR_LABELS[s.company.sector]}</p>
                    </td>
                    <td className="px-5 py-4">{s.assignment.challenge.code}</td>
                    <td className="px-5 py-4 text-slate-700">{TARGET_STANDARD_LABELS[standard] ?? standard}</td>
                    <td className="px-5 py-4 text-slate-600">
                      {s.submittedAt ? formatDate(s.submittedAt) : '—'}
                    </td>
                    <td className="px-5 py-4">
                      {s.auditor ? (
                        <>
                          <p className="font-medium">{s.auditor.organization || 'VVB'}</p>
                          <p className="text-xs text-slate-500">Auditor assigned</p>
                        </>
                      ) : (
                        <span className="text-slate-500">Awaiting assignment</span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <AssignmentStatusBadge status={s.assignment.status} />
                    </td>
                    <td className="px-5 py-4 text-right">
                      {!s.auditor && s.status === 'SUBMITTED' && (
                        <Button variant="secondary" onClick={() => setDialogFor(s._id)}>
                          Assign VVB auditor
                        </Button>
                      )}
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

      {dialogFor && (
        <AssignAuditorDialog
          submissionId={dialogFor}
          onClose={() => setDialogFor(null)}
          onAssigned={() => {
            setDialogFor(null);
            setRefresh((n) => n + 1);
          }}
        />
      )}
    </div>
  );
}