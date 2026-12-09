import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useForm, useWatch } from 'react-hook-form';
import toast from 'react-hot-toast';
import { marketplaceService } from '../../services/marketplaceService';
import { getErrorMessage } from '../../services/api';
import { useQuery } from '../../hooks/useQuery';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';

interface PurchaseFormValues {
  quantity: number;
}

function PurchasePanel({
  listingId,
  availableUnits,
  pricePerUnit,
  onPurchased,
}: {
  listingId: string;
  availableUnits: number;
  pricePerUnit: number;
  onPurchased: () => void;
}) {
  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PurchaseFormValues>({
    defaultValues: { quantity: 1 },
  });

  const quantity = Number(useWatch({ control, name: 'quantity' })) || 0;
  const total = Math.round(quantity * pricePerUnit * 100) / 100;

  const onSubmit = async (values: PurchaseFormValues) => {
    try {
      await marketplaceService.purchase(listingId, Number(values.quantity));
      toast.success('Simulated credit purchase completed');
      reset({ quantity: 1 });
      onPurchased();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-slate-900">Simulated Purchase</h2>
        <Badge>Simulated</Badge>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">Quantity (units)</label>
        <input
          type="number"
          step="any"
          {...register('quantity', {
            required: 'Quantity is required',
            min: { value: 0.0001, message: 'Minimum purchase is 0.0001 units' },
            max: {
              value: availableUnits > 0 ? availableUnits : 0.0001,
              message: `Available: ${availableUnits}`,
            },
          })}
          className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
        />
        {errors.quantity && <p className="mt-1 text-xs text-red-600">{errors.quantity.message}</p>}
      </div>

      <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-sm">
        <span className="text-slate-600">Estimated total (simulated)</span>
        <span className="font-mono font-semibold text-slate-900">{total}</span>
      </div>

      <Button
        type="submit"
        loading={isSubmitting}
        disabled={availableUnits <= 0}
        className="w-full"
      >
        {availableUnits > 0 ? 'Complete simulated purchase' : 'Sold out'}
      </Button>
    </form>
  );
}

export default function ListingDetailPage({
  basePath = '/marketplace',
}: {
  basePath?: string;
}) {
  const { id } = useParams<{ id: string }>();
  const [refresh, setRefresh] = useState(0);

  const { data: listing, loading } = useQuery(
    () => (id ? marketplaceService.detail(id) : Promise.reject(new Error('Missing listing ID'))),
    [id, refresh],
    (message) => {
      if (id) toast.error(message);
    }
  );

  if (loading && !listing) {
    return <div className="h-48 animate-pulse rounded-2xl bg-slate-200/60" />;
  }

  if (!listing) {
    return (
      <div className="space-y-4">
        <Link
          to={basePath}
          className="inline-flex items-center text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          ← Back to listings
        </Link>
        <EmptyState title="Listing not found" />
      </div>
    );
  }

  const availableUnits = Number(listing.availableQuantity ?? 0);
  const pricePerUnit = Number(listing.pricePerUnit ?? 0);

  return (
    <div className="space-y-6">
      <Link
        to={basePath}
        className="inline-flex items-center text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        ← Back to listings
      </Link>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">
              {listing.companyName} · {[listing.district, listing.state].filter(Boolean).join(', ')}
            </span>
            <Badge>{listing.status ?? 'ACTIVE'}</Badge>
          </div>

          <h1 className="text-2xl font-bold text-slate-900">{listing.projectName}</h1>

          <div className="grid gap-4 sm:grid-cols-3 text-sm">
            <div className="rounded-xl bg-slate-50 p-3.5">
              <div className="text-xs text-slate-500">Available units</div>
              <div className="mt-1 font-mono font-semibold">{availableUnits}</div>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <div className="text-xs text-slate-500">Price per unit</div>
              <div className="mt-1 font-mono font-semibold">{pricePerUnit}</div>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <div className="text-xs text-slate-500">Estimated tCO2e</div>
              <div className="mt-1 font-mono font-semibold">{listing.estimatedTco2e ?? '—'}</div>
            </div>
          </div>
        </div>

        <div>
          <PurchasePanel
            listingId={listing._id}
            availableUnits={availableUnits}
            pricePerUnit={pricePerUnit}
            onPurchased={() => setRefresh((n) => n + 1)}
          />
        </div>
      </div>
    </div>
  );
}