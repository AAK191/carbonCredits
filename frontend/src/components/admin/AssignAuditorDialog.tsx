import { useState } from 'react';
import toast from 'react-hot-toast';
import { adminService } from '../../services/adminService';
import { getErrorMessage } from '../../services/api';
import { useQuery } from '../../hooks/useQuery';
import { Button } from '../common/Button';
import { TARGET_STANDARD_LABELS } from '../../utils/lifecycle';

interface AssignAuditorDialogProps {
  submissionId: string;
  onClose: () => void;
  onAssigned: () => void;
}

export function AssignAuditorDialog({ submissionId, onClose, onAssigned }: AssignAuditorDialogProps) {
  const report = useQuery(() => adminService.eligibleAuditors(submissionId), [submissionId]);
  const [selected, setSelected] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const data = report.data;

  const assign = async (mode: 'manual' | 'round_robin') => {
    setBusy(true);
    try {
      const result = await adminService.assignAuditor(submissionId, {
        mode,
        auditorId: mode === 'manual' ? (selected ?? undefined) : undefined,
        reason: mode === 'manual' ? reason.trim() : undefined,
      });
      toast.success(`Assigned to ${result.assignedTo.organization}`);
      onAssigned();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="max-h-[90vh] w-full max-w-2xl space-y-6 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">Assign independent VVB auditor</h2>
            {data && (
              <p className="text-sm text-slate-500">
                Target standard: {TARGET_STANDARD_LABELS[data.standard] ?? data.standard}
              </p>
            )}
          </div>
          <button onClick={onClose} className="text-sm text-slate-500 hover:text-slate-800">
            Close
          </button>
        </div>

        {report.loading && <div className="h-32 animate-pulse rounded-xl bg-slate-200/60" />}
        {report.error && <p className="text-sm text-red-600">{report.error}</p>}

        {data?.blockedReason && (
          <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">{data.blockedReason}</div>
        )}

        {data && !data.blockedReason && (
          <>
            <section className="space-y-3">
              <h3 className="text-sm font-semibold">Eligible auditors</h3>
              {data.eligible.length === 0 && (
                <p className="text-sm text-slate-500">No auditor currently meets every rule for this submission.</p>
              )}
              <ul className="space-y-2">
                {data.eligible.map((a) => (
                  <li key={a.userId}>
                    <label
                      className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3 text-sm ${
                        selected === a.userId ? 'border-brand-emerald bg-brand-emerald/5' : 'border-slate-200'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="auditor"
                          checked={selected === a.userId}
                          onChange={() => setSelected(a.userId)}
                        />
                        <span>
                          <span className="block font-medium">{a.name}</span>
                          <span className="block text-xs text-slate-500">
                            {a.organization} · {a.accreditationId || 'no accreditation ID'}
                          </span>
                        </span>
                      </span>
                      <span className="text-xs text-slate-500">{a.openReviews} open</span>
                    </label>
                  </li>
                ))}
              </ul>
            </section>

            {selected && (
              <div className="space-y-2">
                <label htmlFor="assign-reason" className="text-sm font-semibold">
                  Reason for choosing this auditor
                </label>
                <textarea
                  id="assign-reason"
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="For example: sector experience or availability. At least 10 characters."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              <Button
                onClick={() => assign('round_robin')}
                loading={busy}
                disabled={data.eligible.length === 0}
              >
                Assign automatically (fewest open reviews)
              </Button>
              <Button
                variant="secondary"
                onClick={() => assign('manual')}
                loading={busy}
                disabled={!selected || reason.trim().length < 10}
              >
                Assign selected auditor
              </Button>
            </div>

            {data.excluded.length > 0 && (
              <details className="rounded-xl border border-slate-200 p-4 text-sm">
                <summary className="cursor-pointer font-semibold">Not eligible ({data.excluded.length})</summary>
                <ul className="mt-3 space-y-2">
                  {data.excluded.map((a) => (
                    <li key={a.userId} className="text-slate-600">
                      <span className="font-medium">{a.name}</span> · {a.organization}:{' '}
                      <span className="text-amber-800">{a.reason}</span>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </>
        )}
      </div>
    </div>
  );
}