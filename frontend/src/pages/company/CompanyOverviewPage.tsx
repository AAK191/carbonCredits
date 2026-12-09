import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { assignmentService } from '../../services/assignmentService';
import { getErrorMessage } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import type { AssignmentSummary } from '../../types/challenge';

export default function CompanyOverviewPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<AssignmentSummary | null>(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    assignmentService
      .summary()
      .then(setSummary)
      .catch((error) => {
        setLoadError(true);
        toast.error(getErrorMessage(error));
      });
  }, []);

  if (loadError) {
    return <p className="text-sm text-red-600">The overview could not be loaded.</p>;
  }
  if (!summary) {
    return <div className="h-72 animate-pulse rounded-2xl bg-slate-200/60" />;
  }

  const cards = [
    { label: 'Available challenges', value: summary.availableChallenges, hint: 'Matched to your sector' },
    { label: 'In progress', value: summary.inProgress },
    { label: 'Submitted', value: summary.submitted },
    { label: 'Cleared', value: summary.cleared },
    { label: 'Changes requested', value: summary.changesRequested },
  ];

  const chartData = [
    { status: 'In progress', count: summary.inProgress },
    { status: 'Submitted', count: summary.submitted },
    { status: 'Changes requested', count: summary.changesRequested },
    { status: 'Unclear', count: summary.unclear },
    { status: 'Cleared', count: summary.cleared },
    { status: 'Rejected', count: summary.rejected },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Welcome, {user?.name}</h1>
          <p className="text-sm text-slate-500">Your carbon-reduction programme at a glance</p>
        </div>
        <Link
          to="/company/recommended"
          className="rounded-xl bg-brand-forest px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-forest/90"
        >
          View recommended challenges
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((card) => (
          <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">{card.label}</p>
            <p className="mt-2 text-3xl font-bold text-brand-ink">{card.value}</p>
            {card.hint && <p className="mt-1 text-xs text-slate-400">{card.hint}</p>}
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold">Challenge status distribution</h2>
        <p className="text-sm text-slate-500">Number of challenges in each status</p>
        <div className="mt-6 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="status" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#16A36A" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}