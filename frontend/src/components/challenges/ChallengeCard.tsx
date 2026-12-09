import { Link } from 'react-router-dom';
import type { Challenge } from '../../types/challenge';
import { CATEGORY_LABELS, DIFFICULTY_LABELS } from '../../utils/labels';
import { AssignmentStatusBadge, Badge } from '../common/Badge';

export function ChallengeCard({ challenge }: { challenge: Challenge }) {
  return (
    <Link
      to={`/company/challenges/${challenge._id}`}
      className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-brand-emerald/40 hover:shadow-md"
    >
      <div className="flex flex-wrap gap-2">
        {challenge.isRecommended && <Badge tone="emerald">Recommended</Badge>}
        {challenge.myAssignment && <AssignmentStatusBadge status={challenge.myAssignment.status} />}
      </div>

      <p className="mt-3 text-xs font-medium text-slate-500">
        {challenge.code} · {CATEGORY_LABELS[challenge.category]}
      </p>
      <h3 className="mt-1 font-semibold text-brand-ink group-hover:text-brand-forest">
        {challenge.title}
      </h3>
      <p className="mt-2 line-clamp-3 text-sm text-slate-600">{challenge.description}</p>

      <div className="mt-auto flex items-center justify-between pt-4 text-xs text-slate-500">
        <span>{DIFFICULTY_LABELS[challenge.difficulty]}</span>
        <span>{challenge.expectedDurationDays} days</span>
      </div>
    </Link>
  );
}