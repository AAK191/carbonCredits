import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { auditorService } from '../../services/auditorService';
import { getErrorMessage } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import type { AuditorDashboard } from '../../types/review';

export default function AuditorOverviewPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<AuditorDashboard | null>(null);
  const isApproved = user?.approvalStatus === 'APPROVED';

  useEffect(() => {
    if (!isApproved) return;
    auditorService
      .dashboard()
      .then(setSummary)
      .catch((error) => toast.error(getErrorMessage(error)));
  }, [isApproved]);

  const cards = summary
    ? [
        { label: 'Assigned projects', value: summary.assigned },
        { label: 'Pending reviews', value: summary.pending },
        { label: 'Completed reviews', value: summary.completed },
        { label: 'Cleared', value: summary.cleared },
        { label: 'Changes requested', value: summary.changesRequested },
        { label: 'Rejected', value: summary.rejected },
      ]
    : [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Welcome, {user?.name}</h1>
        <p className="text-sm text-slate-500">Independent review of carbon-reduction evidence</p>
      </div>

      {!isApproved && (
        <p className="text-sm text-slate-600">Dashboard figures become available after administrator approval.</p>
      )}

      {isApproved && !summary && <div className="h-40 animate-pulse rounded-2xl bg-slate-200/60" />}

      {summary && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => (
            <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm text-slate-500">{card.label}</p>
              <p className="mt-2 text-3xl font-bold text-brand-ink">{card.value}</p>
            </div>
          ))}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600 shadow-sm">
        <p className="font-semibold text-brand-ink">Reviewer responsibilities</p>
        <p className="mt-2">
          A matching SHA-256 hash confirms that a file matches the bytes recorded at upload. It does not prove that
          the document is authentic or that its measurements are true. Those judgements are your responsibility, and
          each decision requires a written comment.
        </p>
      </div>
    </div>
  );
}