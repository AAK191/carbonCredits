import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { adminService } from '../../services/adminService';
import { getErrorMessage } from '../../services/api';
import type { DashboardSummary } from '../../types/admin';
import type { AssignmentStatus } from '../../types/challenge';
import { ASSIGNMENT_STATUS_LABELS } from '../../utils/labels';
import { formatNumber } from '../../utils/format';
import { SimulatedNotice } from '../../components/common/SimulatedNotice';

interface Card {
  label: string;
  value: string | number;
  to?: string;
  hint?: string;
}

export default function AdminOverviewPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);

  useEffect(() => {
    adminService
      .dashboard()
      .then(setSummary)
      .catch((error) => toast.error(getErrorMessage(error)));
  }, []);

  if (!summary) return <div className="h-64 animate-pulse rounded-2xl bg-slate-200/60" />;

  const cards: Card[] = [
    { label: 'Companies', value: summary.companies, to: '/admin/companies' },
    { label: 'Buyers', value: summary.buyers, to: '/admin/buyers' },
    { label: 'Auditors pending approval', value: summary.auditorsPending, to: '/admin/auditors', hint: 'Needs action' },
    { label: 'Approved auditors', value: summary.auditorsApproved, to: '/admin/auditors' },
    { label: 'Active challenges', value: `${summary.challenges.active} of ${summary.challenges.total}`, to: '/admin/challenges' },
    { label: 'Awaiting auditor', value: summary.pipeline.awaitingReview, to: '/admin/submissions?state=awaiting', hint: 'Needs assignment' },
    { label: 'Under review', value: summary.pipeline.inReview, to: '/admin/submissions' },
    { label: 'Eligibility pending', value: summary.pipeline.eligibilityPending, to: '/admin/credits', hint: 'Cleared, not assessed' },
    { label: 'Active listings', value: summary.credits.activeListings, to: '/admin/listings' },
    { label: 'Simulated purchases', value: summary.transactions.count, to: '/admin/transactions' },
  ];

  const chartData = Object.entries(summary.assignmentStatus).map(([status, count]) => ({
    status: ASSIGNMENT_STATUS_LABELS[status as AssignmentStatus] ?? status,
    count,
  }));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Platform overview</h1>
        <p className="text-sm text-slate-500">Live counts from the database</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {cards.map((card) => {
          const body = (
            <>
              <p className="text-sm text-slate-500">{card.label}</p>
              <p className="mt-2 text-2xl font-bold text-brand-ink">{card.value}</p>
              {card.hint && <p className="mt-1 text-xs text-amber-700">{card.hint}</p>}
            </>
          );
          return card.to ? (
            <Link key={card.label} to={card.to} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-brand-emerald/40">
              {body}
            </Link>
          ) : (
            <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              {body}
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
          <h2 className="font-semibold">Assignments by status</h2>
          <div className="mt-6 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="status" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#104C3B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-semibold">Simulated marketplace volume</h2>
          <p className="text-3xl font-bold text-brand-ink">{formatNumber(summary.transactions.simulatedQuantity, 4)} tCO2e</p>
          <p className="text-sm text-slate-600">
            Demonstration value: ₹{formatNumber(summary.transactions.simulatedValue, 2)} across{' '}
            {summary.transactions.count} purchase(s).
          </p>
          <SimulatedNotice compact />
        </div>
      </div>
    </div>
  );
}