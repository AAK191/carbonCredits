import { useState } from 'react';
import toast from 'react-hot-toast';
import { adminService } from '../../services/adminService';
import { useQuery } from '../../hooks/useQuery';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';

export type EligibilityFilter = 'unassessed' | 'eligible' | 'not_eligible' | 'all';

interface EligibilityRow {
  _id?: string;
  submissionId?: string;
  company?: { companyName?: string };
  companyName?: string;
  challenge?: { title?: string };
  projectName?: string;
  assessmentStatus?: string;
  eligibilityStatus?: string;
  status?: string;
}

const FILTERS: { value: EligibilityFilter; label: string }[] = [
  { value: 'unassessed', label: 'Unassessed' },
  { value: 'eligible', label: 'Eligible' },
  { value: 'not_eligible', label: 'Not eligible' },
  { value: 'all', label: 'All' },
];

export default function AdminCreditsPage() {
  const [status, setStatus] = useState<EligibilityFilter>('unassessed');
  const [refresh, setRefresh] = useState(0);

  const { data, loading } = useQuery(
    () => adminService.eligibility(status),
    [status, refresh],
    (message) => toast.error(message)
  );

  const items: EligibilityRow[] = Array.isArray(data) ? (data as EligibilityRow[]) : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Credit Eligibility & Allocations</h1>
          <p className="text-sm text-slate-500">Assess cleared submissions and issue simulated credit allocations.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setStatus(f.value)}
              className={`rounded-xl px-3.5 py-2 text-sm font-medium ${
                status === f.value
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-700'
              }`}
            >
              {f.label}
            </button>
          ))}
          <Button onClick={() => setRefresh((n) => n + 1)}>Refresh</Button>
        </div>
      </div>

      {loading && items.length === 0 && <div className="h-48 animate-pulse rounded-2xl bg-slate-200/60" />}
      {!loading && items.length === 0 && <EmptyState title="No records in this eligibility filter" />}

      {items.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((item) => (
            <div
              key={item._id ?? item.submissionId}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900">
                  {item.company?.companyName ?? item.companyName ?? 'Company'}
                </span>
                <Badge>{item.assessmentStatus ?? item.eligibilityStatus ?? item.status ?? status}</Badge>
              </div>
              <p className="text-sm text-slate-600">
                {item.challenge?.title ?? item.projectName ?? 'Cleared submission'}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}