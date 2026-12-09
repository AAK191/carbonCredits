import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminService } from '../../services/adminService';
import { getErrorMessage } from '../../services/api';
import type { AdminAllocation, AdminListing } from '../../types/admin';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { SimulatedNotice } from '../../components/common/SimulatedNotice';
import { formatNumber } from '../../utils/format';

// Stored quantities are integers in 1/10,000 tCO2e.
const toTco2e = (units: number) => units / 10000;

const statusTone = { ACTIVE: 'emerald', PAUSED: 'amber', SOLD_OUT: 'slate', WITHDRAWN: 'red' } as const;

export default function AdminListingsPage() {
  const [listings, setListings] = useState<AdminListing[] | null>(null);
  const [allocations, setAllocations] = useState<AdminAllocation[]>([]);
  const [allocationId, setAllocationId] = useState('');
  const [projectName, setProjectName] = useState('');
  const [price, setPrice] = useState('');
  const [saving, setSaving] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    adminService
      .listings()
      .then(setListings)
      .catch((error) => toast.error(getErrorMessage(error)));
    adminService
      .allocations()
      .then(setAllocations)
      .catch((error) => toast.error(getErrorMessage(error)));
  }, [refresh]);

  const listedAllocationIds = new Set(listings?.map((l) => l.allocation) ?? []);
  const unlisted = allocations.filter((a) => a.status === 'DEMO_APPROVED' && !listedAllocationIds.has(a._id));

  const publish = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      await adminService.createListing({
        allocationId,
        projectName: projectName.trim(),
        indicativePricePerUnit: Number(price),
      });
      toast.success('Listing published');
      setAllocationId('');
      setProjectName('');
      setPrice('');
      setRefresh((n) => n + 1);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (listing: AdminListing, status: 'ACTIVE' | 'PAUSED' | 'WITHDRAWN') => {
    if (status === 'WITHDRAWN' && !window.confirm('Withdraw this listing? It will be hidden from the marketplace and cannot be restored.')) return;
    try {
      await adminService.updateListing(listing._id, { status });
      toast.success('Listing updated');
      setRefresh((n) => n + 1);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const field = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-emerald';

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Marketplace Listings</h1>
        <p className="text-sm text-slate-500">Only approved simulated allocations can be listed. Prices are demonstration values.</p>
      </div>

      <SimulatedNotice compact />

      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold">Publish a listing</h2>
        {unlisted.length === 0 ? (
          <p className="text-sm text-slate-500">Every approved allocation is already listed. Create a new allocation from the Credits page first.</p>
        ) : (
          <form onSubmit={publish} className="grid gap-4 md:grid-cols-4 md:items-end">
            <label className="space-y-1.5 text-sm font-medium md:col-span-2">
              Allocation
              <select required value={allocationId} onChange={(e) => setAllocationId(e.target.value)} className={field}>
                <option value="">Select an allocation</option>
                {unlisted.map((a) => (
                  <option key={a._id} value={a._id}>
                    {a.company.companyName}: {formatNumber(a.simulatedQuantity, 4)} tCO2e
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5 text-sm font-medium">
              Project name
              <input required minLength={3} value={projectName} onChange={(e) => setProjectName(e.target.value)} className={field} />
            </label>
            <label className="space-y-1.5 text-sm font-medium">
              Demo price (₹ per tCO2e)
              <input required type="number" min={0.01} step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} className={field} />
            </label>
            <div className="md:col-span-4">
              <Button type="submit" loading={saving}>Publish listing</Button>
            </div>
          </form>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Listings</h2>
        {!listings && <div className="h-40 animate-pulse rounded-2xl bg-slate-200/60" />}
        {listings && listings.length === 0 && <EmptyState title="No listings yet" />}

        {listings && listings.length > 0 && (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Project</th>
                  <th className="px-5 py-3 font-medium">Available / total</th>
                  <th className="px-5 py-3 font-medium">Price (demo)</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {listings.map((l) => (
                  <tr key={l._id}>
                    <td className="px-5 py-4">
                      <p className="font-medium">{l.projectName}</p>
                      <p className="text-xs text-slate-500">{l.companyName} · {l.state}</p>
                    </td>
                    <td className="px-5 py-4">
                      {formatNumber(toTco2e(l.availableUnits), 4)} / {formatNumber(toTco2e(l.totalUnits), 4)} tCO2e
                    </td>
                    <td className="px-5 py-4">₹{formatNumber(l.indicativePricePerUnit, 2)}</td>
                    <td className="px-5 py-4"><Badge tone={statusTone[l.status]}>{l.status.replace('_', ' ').toLowerCase()}</Badge></td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        {l.status === 'ACTIVE' && <Button variant="ghost" onClick={() => changeStatus(l, 'PAUSED')}>Pause</Button>}
                        {l.status === 'PAUSED' && <Button variant="ghost" onClick={() => changeStatus(l, 'ACTIVE')}>Resume</Button>}
                        {(l.status === 'ACTIVE' || l.status === 'PAUSED' || l.status === 'SOLD_OUT') && (
                          <Button variant="ghost" onClick={() => changeStatus(l, 'WITHDRAWN')}>Withdraw</Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}