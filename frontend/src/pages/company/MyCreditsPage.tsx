import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { creditService } from '../../services/creditService';
import { getErrorMessage } from '../../services/api';
import type { CreditAllocationView, CreditTotals } from '../../types/credit';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { SimulatedNotice } from '../../components/common/SimulatedNotice';
import { formatDate, formatNumber } from '../../utils/format';

export default function MyCreditsPage() {
  const [allocations, setAllocations] = useState<CreditAllocationView[] | null>(null);
  const [totals, setTotals] = useState<CreditTotals | null>(null);

  useEffect(() => {
    creditService
      .mine()
      .then((data) => {
        setAllocations(data.allocations);
        setTotals(data.totals);
      })
      .catch((error) => toast.error(getErrorMessage(error)));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">My Credits</h1>
        <p className="text-sm text-slate-500">Simulated allocations from cleared challenges</p>
      </div>

      <SimulatedNotice />

      {!allocations && <div className="h-40 animate-pulse rounded-2xl bg-slate-200/60" />}

      {allocations && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm text-slate-500">Simulated quantity (tCO2e)</p>
              <p className="mt-2 text-3xl font-bold text-brand-ink">
                {formatNumber(totals?.simulatedQuantity ?? 0, 4)}
              </p>
              <p className="mt-1 text-xs text-slate-400">Demonstration only. Not officially issued.</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm text-slate-500">Allocations</p>
              <p className="mt-2 text-3xl font-bold text-brand-ink">{allocations.length}</p>
            </div>
          </div>

          {allocations.length === 0 && (
            <EmptyState title="No simulated credits yet">
              Credits are allocated only after a challenge is cleared and an administrator confirms eligibility.
            </EmptyState>
          )}

          {allocations.length > 0 && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-medium">Challenge</th>
                    <th className="px-5 py-3 font-medium">Estimated tCO2e</th>
                    <th className="px-5 py-3 font-medium">Simulated quantity</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 font-medium">Allocated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {allocations.map((a) => (
                    <tr key={a._id}>
                      <td className="px-5 py-4">
                        <p className="font-medium">{a.assignment.challenge.title}</p>
                        <p className="text-xs text-slate-500">{a.assignment.challenge.code}</p>
                      </td>
                      <td className="px-5 py-4">{formatNumber(a.estimatedTco2e, 4)}</td>
                      <td className="px-5 py-4">
                        {formatNumber(a.simulatedQuantity, 4)} <span className="text-xs text-slate-500">{a.unit}</span>
                      </td>
                      <td className="px-5 py-4 space-y-1">
                        <Badge tone="amber">Demo approved</Badge>
                        <p className="text-xs text-slate-500">Not officially issued</p>
                      </td>
                      <td className="px-5 py-4 text-slate-600">{formatDate(a.allocatedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}