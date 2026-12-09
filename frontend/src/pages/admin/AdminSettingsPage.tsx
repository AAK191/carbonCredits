import { useEffect, useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';
import { adminService } from '../../services/adminService';
import { getErrorMessage } from '../../services/api';
import type { EmissionFactorRecord } from '../../types/admin';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { formatDate } from '../../utils/format';

export default function AdminSettingsPage() {
  const [factors, setFactors] = useState<EmissionFactorRecord[] | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [saving, setSaving] = useState(false);
  const [value, setValue] = useState('');
  const [source, setSource] = useState('');
  const [validFrom, setValidFrom] = useState('');
  const [validTo, setValidTo] = useState('');

  useEffect(() => {
    adminService
      .factors()
      .then(setFactors)
      .catch((error) => toast.error(getErrorMessage(error)));
  }, [refresh]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      await adminService.createFactor({
        key: 'GRID_ELECTRICITY',
        value: Number(value),
        source: source.trim(),
        validFrom,
        ...(validTo ? { validTo } : {}),
      });
      toast.success('Emission factor recorded');
      setValue('');
      setSource('');
      setValidFrom('');
      setValidTo('');
      setRefresh((n) => n + 1);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const field = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-emerald';

  return (
    <div className="max-w-5xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Platform Settings</h1>
        <p className="text-sm text-slate-500">Emission factors used for tCO2e estimates. Each factor needs a verifiable source.</p>
      </div>

      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold">Record a grid electricity factor</h2>
        <p className="text-sm text-amber-800">
          Enter a value from a published source you have checked yourself. Existing assessments keep the factor they were recorded with.
        </p>
        <form onSubmit={submit} noValidate className="grid gap-4 md:grid-cols-2">
          <label className="space-y-1.5 text-sm font-medium">
            Factor (tCO2e per kWh)
            <input required type="number" step="any" min="0" value={value} onChange={(e) => setValue(e.target.value)} className={field} />
          </label>
          <label className="space-y-1.5 text-sm font-medium">
            Source citation
            <input required minLength={5} value={source} onChange={(e) => setSource(e.target.value)} placeholder="Publisher, document title, version and year" className={field} />
          </label>
          <label className="space-y-1.5 text-sm font-medium">
            Valid from
            <input required type="date" value={validFrom} onChange={(e) => setValidFrom(e.target.value)} className={field} />
          </label>
          <label className="space-y-1.5 text-sm font-medium">
            Valid to (optional)
            <input type="date" value={validTo} onChange={(e) => setValidTo(e.target.value)} className={field} />
          </label>
          <div className="md:col-span-2">
            <Button type="submit" loading={saving}>Record factor</Button>
          </div>
        </form>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Recorded factors</h2>
        {!factors && <div className="h-32 animate-pulse rounded-2xl bg-slate-200/60" />}
        {factors && factors.length === 0 && (
          <EmptyState title="No factors recorded">Without an active factor, calculations show reductions but no tCO2e figure.</EmptyState>
        )}
        {factors && factors.length > 0 && (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Key</th>
                  <th className="px-5 py-3 font-medium">Value</th>
                  <th className="px-5 py-3 font-medium">Source</th>
                  <th className="px-5 py-3 font-medium">Valid</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {factors.map((f) => (
                  <tr key={f._id}>
                    <td className="px-5 py-4 font-mono text-xs">{f.key}</td>
                    <td className="px-5 py-4">{f.value} {f.outputUnit} per {f.inputUnit}</td>
                    <td className="px-5 py-4 text-slate-600">{f.source}</td>
                    <td className="px-5 py-4 text-slate-600">
                      {formatDate(f.validFrom)} {f.validTo ? `to ${formatDate(f.validTo)}` : 'onwards'}
                    </td>
                    <td className="px-5 py-4"><Badge tone={f.isActive ? 'emerald' : 'slate'}>{f.isActive ? 'Active' : 'Inactive'}</Badge></td>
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