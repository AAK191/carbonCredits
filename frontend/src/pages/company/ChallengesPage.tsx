import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { challengeService } from '../../services/challengeService';
import type { ChallengeCategory } from '../../types/challenge';
import { useQuery } from '../../hooks/useQuery';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination as PaginationControl } from '../../components/common/Pagination';

interface ChallengeFilterState {
  page: number;
  limit: number;
  category: string;
  search: string;
}

const CATEGORIES: { value: string; label: string }[] = [
  { value: '', label: 'All categories' },
  { value: 'ENERGY_EFFICIENCY', label: 'Energy efficiency' },
  { value: 'RENEWABLE_ENERGY', label: 'Renewable energy' },
  { value: 'AGRICULTURE', label: 'Agriculture' },
  { value: 'WATER_CONSERVATION', label: 'Water conservation' },
];

export default function ChallengesPage({
  mode: initialMode,
}: {
  mode?: 'recommended' | 'all' | 'explore';
}) {
  const [mode, setMode] = useState<'recommended' | 'all'>(
    initialMode === 'explore' || initialMode === 'all' ? 'all' : 'recommended'
  );
  const [filters, setFilters] = useState<ChallengeFilterState>({
    page: 1,
    limit: 10,
    category: '',
    search: '',
  });

  const { data, loading } = useQuery(
    () =>
      challengeService.list({
        view: mode,
        page: filters.page,
        limit: filters.limit,
        category: (filters.category || undefined) as ChallengeCategory | undefined,
        search: filters.search.trim() || undefined,
      }),
    [mode, filters],
    (message) => toast.error(message)
  );

  const challenges = data?.challenges ?? null;
  const pagination = data?.pagination ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Challenges</h1>
          <p className="text-sm text-slate-500">
            Explore recommended challenges for your sector or browse the full catalog.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setMode('recommended');
              setFilters((f) => ({ ...f, page: 1 }));
            }}
            className={`rounded-xl px-3.5 py-2 text-sm font-medium ${
              mode === 'recommended'
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-700'
            }`}
          >
            Recommended
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('all');
              setFilters((f) => ({ ...f, page: 1 }));
            }}
            className={`rounded-xl px-3.5 py-2 text-sm font-medium ${
              mode === 'all'
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-700'
            }`}
          >
            All challenges
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={filters.search}
          onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))}
          placeholder="Search challenges..."
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
        />
        <select
          value={filters.category}
          onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value, page: 1 }))}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
        >
          {CATEGORIES.map((cat) => (
            <option key={cat.value || 'ALL'} value={cat.value}>
              {cat.label}
            </option>
          ))}
        </select>
      </div>

      {loading && !challenges && <div className="h-48 animate-pulse rounded-2xl bg-slate-200/60" />}
      {challenges && challenges.length === 0 && <EmptyState title="No challenges match your filters" />}

      {challenges && challenges.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {challenges.map((item) => (
            <Link
              key={item._id}
              to={`/company/challenges/${item._id}`}
              className="block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs text-slate-500">{item.code}</span>
                <Badge>{item.category}</Badge>
              </div>
              <h2 className="text-lg font-semibold">{item.title}</h2>
              <p className="text-sm text-slate-600">{item.objective ?? item.description}</p>
            </Link>
          ))}
        </div>
      )}

      {pagination && (
        <PaginationControl
          page={pagination.page}
          totalPages={pagination.totalPages}
          onChange={(nextPage) => setFilters((f) => ({ ...f, page: nextPage }))}
        />
      )}
    </div>
  );
}