import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { marketplaceService } from '../../services/marketplaceService';
import { useQuery } from '../../hooks/useQuery';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination as PaginationControl } from '../../components/common/Pagination';
import type { Listing } from '../../types/marketplace';

interface BrowseFilters {
  page: number;
  limit: number;
  sector: string;
  q: string;
}

export default function MarketplacePage({ basePath = '/marketplace' }: { basePath?: string }) {
  const [params, setParams] = useState<BrowseFilters>({
    page: 1,
    limit: 12,
    sector: '',
    q: '',
  });

  const { data, loading } = useQuery(
    () =>
      marketplaceService.browse({
        page: params.page,
        limit: params.limit,
        sector: params.sector || undefined,
        q: params.q.trim() || undefined,
      }),
    [params],
    (message) => toast.error(message)
  );

  const listings = data?.listings ?? null;
  const pagination = data?.pagination ?? null;
  const normalizedBase = basePath.replace(/\/$/, '');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Simulated Carbon Marketplace</h1>
          <p className="text-sm text-slate-500">
            Browse verified project allocations and complete simulated credit purchases.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={params.q}
            onChange={(e) => setParams((p) => ({ ...p, q: e.target.value, page: 1 }))}
            placeholder="Search listings..."
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
          />
          <input
            type="text"
            value={params.sector}
            onChange={(e) => setParams((p) => ({ ...p, sector: e.target.value, page: 1 }))}
            placeholder="Filter by sector..."
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
          />
        </div>
      </div>

      {loading && !listings && <div className="h-48 animate-pulse rounded-2xl bg-slate-200/60" />}
      {listings && listings.length === 0 && <EmptyState title="No marketplace listings found" />}

      {listings && listings.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {listings.map((listing: Listing) => (
            <Link
              key={listing._id}
              to={`${normalizedBase}/${listing._id}`}
              className="block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500">{listing.companyName}</span>
                <Badge>Simulated</Badge>
              </div>
              <h2 className="text-lg font-semibold">{listing.projectName}</h2>
              <p className="text-sm text-slate-600">
                Available: {listing.availableQuantity} units
              </p>
            </Link>
          ))}
        </div>
      )}

      {pagination && (
        <PaginationControl
          page={pagination.page}
          totalPages={pagination.totalPages}
          onChange={(nextPage) => setParams((p) => ({ ...p, page: nextPage }))}
        />
      )}
    </div>
  );
}