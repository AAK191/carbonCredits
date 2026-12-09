import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { marketplaceService } from '../../services/marketplaceService';
import { getErrorMessage } from '../../services/api';
import type { Listing } from '../../types/marketplace';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { DemoBanner } from '../../components/marketplace/DemoBanner';
import { ListingCard } from '../../components/marketplace/ListingCard';

export default function SavedProjectsPage() {
  const [listings, setListings] = useState<Listing[] | null>(null);

  const load = () =>
    marketplaceService
      .saved()
      .then(setListings)
      .catch((error) => toast.error(getErrorMessage(error)));

  useEffect(() => {
    load();
  }, []);

  const remove = async (id: string) => {
    try {
      await marketplaceService.unsave(id);
      toast.success('Removed from saved projects');
      await load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <div className="space-y-6">
      <DemoBanner />
      <div>
        <h1 className="text-2xl font-bold">Saved projects</h1>
        <p className="text-sm text-slate-500">Projects you have bookmarked for later review</p>
      </div>

      {!listings && <div className="h-48 animate-pulse rounded-2xl bg-slate-200/60" />}

      {listings && listings.length === 0 && (
        <EmptyState title="No saved projects">Save a project from the marketplace to find it here.</EmptyState>
      )}

      {listings && listings.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {listings.map((listing) => (
            <div key={listing._id} className="space-y-2">
              <ListingCard listing={listing} basePath="/buyer/listings" />
              <Button variant="ghost" className="w-full" onClick={() => remove(listing._id)}>
                Remove from saved
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}