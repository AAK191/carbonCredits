import { useState } from 'react';
import { Button } from '../common/Button';

export type ReviewOutcome = 'CLEARED' | 'CHANGES_REQUESTED' | 'REJECTED';

const OUTCOMES: { value: ReviewOutcome; label: string; hint: string }[] = [
  {
    value: 'CLEARED',
    label: 'Approve',
    hint: 'Accept the evidence. Needs every checklist item ticked and every document passing its integrity check.',
  },
  {
    value: 'CHANGES_REQUESTED',
    label: 'Request changes',
    hint: 'Return the work to the company with specific instructions. A new cycle opens.',
  },
  {
    value: 'REJECTED',
    label: 'Reject',
    hint: 'Close this submission. It cannot move on to credit eligibility.',
  },
];

interface ReviewDecisionPanelProps {
  checklistComplete: boolean;
  integrityPassed: boolean;
  busy: boolean;
  onDecide: (outcome: ReviewOutcome, comment: string) => void;
}

export function ReviewDecisionPanel({
  checklistComplete,
  integrityPassed,
  busy,
  onDecide,
}: ReviewDecisionPanelProps) {
  const [outcome, setOutcome] = useState<ReviewOutcome | null>(null);
  const [comment, response] = useState('');

  const commentValid = comment.trim().length >= 10;
  const approveBlocked = outcome === 'CLEARED' && (!checklistComplete || !integrityPassed);
  const canSubmit = outcome !== null && commentValid && !approveBlocked && !busy;

  const selectedLabel = OUTCOMES.find((o) => o.value === outcome)?.label.toLowerCase();

  return (
    <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="grid gap-3 md:grid-cols-3">
        {OUTCOMES.map((option) => {
          const selected = outcome === option.value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={selected}
              onClick={() => setOutcome(option.value)}
              className={`rounded-xl border p-4 text-left transition ${
                selected
                  ? 'border-brand-emerald bg-brand-emerald/5 ring-2 ring-brand-emerald/20'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <p className="text-sm font-semibold">{option.label}</p>
              <p className="mt-1 text-xs text-slate-500">{option.hint}</p>
            </button>
          );
        })}
      </div>

      {approveBlocked && (
        <p className="text-sm text-amber-800">
          Approval is locked until every checklist item is ticked and every document passes its integrity check.
        </p>
      )}

      <div className="space-y-1.5">
        <label htmlFor="review-comment" className="text-sm font-semibold">
          Comment for the company <span className="text-red-600">*</span>
        </label>
        <textarea
          id="review-comment"
          rows={4}
          value={comment}
          onChange={(e) => response(e.target.value)}
          placeholder="Name the document, the figure, and what needs to change."
          className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-brand-emerald focus:ring-2 focus:ring-brand-emerald/30"
        />
        <p className="text-xs text-slate-500">
          Required, at least 10 characters. The comment is shown to the company and recorded in the audit log.
        </p>
      </div>

      <Button
        disabled={!canSubmit}
        loading={busy}
        onClick={() => outcome && onDecide(outcome, comment.trim())}
      >
        {outcome ? `Confirm ${selectedLabel}` : 'Choose a decision'}
      </Button>
    </div>
  );
}