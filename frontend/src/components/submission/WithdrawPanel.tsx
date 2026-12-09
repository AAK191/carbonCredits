import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { assignmentService } from '../../services/assignmentService';
import { getErrorMessage } from '../../services/api';
import type { AssignmentStatus } from '../../types/challenge';
import { Button } from '../common/Button';

const OPEN: AssignmentStatus[] = ['IN_PROGRESS', 'CHANGES_REQUESTED', 'UNCLEAR'];

export function WithdrawPanel({ assignmentId, status }: { assignmentId: string; status: AssignmentStatus }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  if (!OPEN.includes(status)) return null;

  const exit = async () => {
    const confirmed = window.confirm(
      'Exit this challenge? It will close and can no longer be edited. Your entries and uploaded files stay on record for the audit trail. If you start the challenge again later, it begins as a new assignment with no evidence carried over.'
    );
    if (!confirmed) return;

    setBusy(true);
    try {
      await assignmentService.withdraw(assignmentId);
      toast.success('You have exited this challenge');
      navigate('/company/my-challenges', { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error));
      setBusy(false);
    }
  };

  return (
    <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="font-semibold text-brand-ink">Exit challenge</h2>
      <p className="text-sm text-slate-600">
        Use this if you no longer intend to complete the challenge. It closes the work without submitting it for review.
      </p>
      <Button variant="secondary" loading={busy} onClick={exit}>
        Exit this challenge
      </Button>
    </section>
  );
}