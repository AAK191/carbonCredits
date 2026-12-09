import type { CalculationResult } from '../../types/submission';
import { formatNumber } from '../../utils/format';
import { Badge } from '../common/Badge';

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl bg-brand-canvas p-4">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-xl font-semibold text-brand-ink">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

export function CalculationPanel({ result }: { result: CalculationResult }) {
  if (result.status === 'NOT_SUPPORTED') {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-600">
        {result.message}
      </div>
    );
  }

  if (result.status === 'INCOMPLETE') {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-600">
        Complete every measurement above to see the estimated impact.
      </div>
    );
  }

  return (
    <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-semibold text-brand-ink">{result.label} estimate</h3>
          <p className="text-xs text-slate-500">Adjusted to current production volume</p>
        </div>
        <Badge tone="amber">ESTIMATED</Badge>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat
          label="Baseline intensity"
          value={`${formatNumber(result.baseline?.intensityKwhPerUnit, 2)} kWh/unit`}
        />
        <Stat
          label="Current intensity"
          value={`${formatNumber(result.current?.intensityKwhPerUnit, 2)} kWh/unit`}
        />
        <Stat
          label="Percentage reduction"
          value={result.reductionPercent === null || result.reductionPercent === undefined ? '—' : `${formatNumber(result.reductionPercent, 2)}%`}
        />
        <Stat
          label="Estimated reduction"
          value={
            result.estimatedTco2e === null || result.estimatedTco2e === undefined
              ? 'Not estimated'
              : `${formatNumber(result.estimatedTco2e, 4)} tCO2e`
          }
          hint={
            result.estimatedTco2e === null
              ? 'Requires an active emission factor'
              : `${formatNumber(result.avoidedElectricityKwh, 0)} kWh avoided`
          }
        />
      </div>

      {result.warnings && result.warnings.length > 0 && (
        <ul className="space-y-2">
          {result.warnings.map((warning) => (
            <li key={warning} className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
              {warning}
            </li>
          ))}
        </ul>
      )}

      <div className="space-y-1 text-xs text-slate-500">
        {result.assumptions?.map((a) => (
          <p key={a}>• {a}</p>
        ))}
      </div>
    </div>
  );
}