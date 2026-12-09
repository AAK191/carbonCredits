import type { ReactNode } from 'react';
import type { AssignmentStatus } from '../../types/challenge';
import { ASSIGNMENT_STATUS_LABELS } from '../../utils/labels';

type Tone = 'emerald' | 'amber' | 'red' | 'slate' | 'sky' | 'forest';

const tones: Record<Tone, string> = {
  emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  amber: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  red: 'bg-red-50 text-red-700 ring-red-600/20',
  slate: 'bg-slate-100 text-slate-700 ring-slate-500/20',
  sky: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  forest: 'bg-brand-forest/10 text-brand-forest ring-brand-forest/20',
};

export function Badge({ tone = 'slate', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

const statusTone: Record<AssignmentStatus, Tone> = {
  IN_PROGRESS: 'slate',
  SUBMITTED: 'sky',
  CHANGES_REQUESTED: 'amber',
  UNCLEAR: 'amber',
  CLEARED: 'emerald',
  REJECTED: 'red',
  WITHDRAWN: 'slate',
};

export function AssignmentStatusBadge({ status }: { status: AssignmentStatus }) {
  return <Badge tone={statusTone[status]}>{ASSIGNMENT_STATUS_LABELS[status]}</Badge>;
}