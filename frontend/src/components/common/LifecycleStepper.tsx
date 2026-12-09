import { CheckCircle2, Circle } from 'lucide-react';
import { LIFECYCLE_STAGES, type StageKey } from '../../utils/lifecycle';

export function LifecycleStepper({ current }: { current: StageKey }) {
  const currentIndex = LIFECYCLE_STAGES.findIndex((s) => s.key === current);

  return (
    <ol className="grid gap-3 md:grid-cols-5">
      {LIFECYCLE_STAGES.map((stage, index) => {
        const done = index < currentIndex;
        const active = index === currentIndex;
        return (
          <li
            key={stage.key}
            className={`rounded-xl border p-4 text-sm ${
              active ? 'border-brand-emerald bg-brand-emerald/5' : 'border-slate-200 bg-white'
            }`}
          >
            <div className="flex items-center gap-2">
              {done ? (
                <CheckCircle2 className="h-4 w-4 text-brand-emerald" />
              ) : (
                <Circle className={`h-4 w-4 ${active ? 'text-brand-emerald' : 'text-slate-300'}`} />
              )}
              <span className="text-xs font-medium text-slate-500">Step {index + 1}</span>
            </div>
            <p className="mt-2 font-semibold text-brand-ink">{stage.label}</p>
            <p className="mt-1 text-xs text-slate-500">Owner: {stage.owner}</p>
          </li>
        );
      })}
    </ol>
  );
}