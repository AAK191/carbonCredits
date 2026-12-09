import { Link } from 'react-router-dom';
import type { Listing, ListingStatus } from '../../types/marketplace';
import { CATEGORY_LABELS, SECTOR_LABELS } from '../../utils/labels';
import { formatNumber } from '../../utils/format';
import { Badge } from '../common/Badge';

const statusBadge: Record<ListingStatus, { tone: 'emerald' | 'amber' | 'slate' | 'red'; label: string }> = {
  ACTIVE: { tone: 'emerald', label: 'Available' },
  PAUSED: { tone: 'amber', label: 'Paused' },
  SOLD_OUT: { tone: 'slate', label: 'Sold out' },
  WITHDRAWN: { tone: 'red', label: 'Withdrawn' },
};

interface ListingCardProps {
  listing: Listing;
  basePath: string;
}

export function ListingCard({ listing, basePath }: ListingCardProps) {
  const status = statusBadge[listing.status];

  return (
    <Link
      to={`${basePath}/${listing._id}`}
      className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-brand-emerald/40 hover:shadow-md"
    >
      <div className="flex flex-wrap gap-2">
        <Badge tone="amber">Simulated</Badge>
        <Badge tone={status.tone}>{status.label}</Badge>
      </div>

      <p className="mt-3 text-xs font-medium text-slate-500">
        {listing.challenge.code} · {CATEGORY_LABELS[listing.challenge.category]}
      </p>
      <h3 className="mt-1 font-semibold text-brand-ink">{listing.projectName}</h3>
      <p className="mt-1 text-sm text-slate-600">
        {listing.companyName} · {SECTOR_LABELS[listing.sector]}
      </p>
      <p className="text-xs text-slate-500">
        {listing.district}, {listing.state}
      </p>

      <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-sm">
        <div>
          <dt className="text-xs text-slate-500">Estimated reduction</dt>
          <dd className="font-medium">{formatNumber(listing.estimatedTco2e, 2)} tCO2e</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Available</dt>
          <dd className="font-medium">{formatNumber(listing.availableQuantity, 4)} tCO2e</dd>
        </div>
        <div className="col-span-2">
          <dt className="text-xs text-slate-500">Indicative price (demo)</dt>
          <dd className="font-medium">₹{formatNumber(listing.pricePerUnit, 2)} per tCO2e</dd>
        </div>
      </dl>

      <p className="mt-3 text-xs text-emerald-700">Auditor review: cleared</p>
    </Link>
  );
}