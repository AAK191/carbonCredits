import { useState } from 'react';
import toast from 'react-hot-toast';
import { adminService } from '../../services/adminService';
import { getErrorMessage } from '../../services/api';
import { useQuery } from '../../hooks/useQuery';
import type { ChainResult } from '../../types/admin';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination as PaginationControl } from '../../components/common/Pagination';
import { formatDate, shortHash } from '../../utils/format';

const ENTITY_TYPES = [
  '',
  'USER',
  'ASSIGNMENT',
  'SUBMISSION',
  'EVIDENCE',
  'LISTING',
  'TRANSACTION',
  'CHALLENGE',
  'EMISSION_FACTOR',
];

export default function AdminAuditPage() {
  const [entityType, setEntityType] = useState('');
  const [page, setPage] = useState(1);
  const [chain, setChain] = useState<ChainResult | null>(null);
  const [checking, setChecking] = useState(false);

  const { data, loading } = useQuery(
    () =>
      adminService.auditEvents({
        page,
        limit: 20,
        entityType: entityType || undefined,
      }),
    [page, entityType],
    (message) => toast.error(message)
  );

  const events = data?.events ?? null;
  const pagination = data?.pagination ?? null;

  const verify = async () => {
    setChecking(true);
    try {
      setChain(await adminService.verifyChain());
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Audit Events</h1>
        <p className="text-sm text-slate-500">
          Append-only, hash-chained records. Verification recomputes every hash from the first event.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-3">
          <Button onClick={verify} loading={checking}>
            Verify chain
          </Button>
          {chain && (
            <Badge tone={chain.valid ? 'emerald' : 'red'}>
              {chain.valid
                ? `Intact: ${chain.eventsChecked} events checked`
                : `Broken at sequence ${chain.brokenAt}: ${chain.reason}`}
            </Badge>
          )}
        </div>
        <select
          value={entityType}
          onChange={(e) => {
            setEntityType(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
        >
          {ENTITY_TYPES.map((t) => (
            <option key={t || 'ALL'} value={t}>
              {t ? t.replace('_', ' ').toLowerCase() : 'All entities'}
            </option>
          ))}
        </select>
      </div>

      {loading && !events && <div className="h-48 animate-pulse rounded-2xl bg-slate-200/60" />}
      {events && events.length === 0 && <EmptyState title="No events recorded for this filter" />}

      {events && events.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[800px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">#</th>
                <th className="px-5 py-3 font-medium">Time</th>
                <th className="px-5 py-3 font-medium">Entity</th>
                <th className="px-5 py-3 font-medium">Action</th>
                <th className="px-5 py-3 font-medium">Actor</th>
                <th className="px-5 py-3 font-medium">Hash</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {events.map((e) => (
                <tr key={e._id}>
                  <td className="px-5 py-3 font-mono text-xs">{e.sequence}</td>
                  <td className="px-5 py-3 text-slate-600">{formatDate(e.timestamp)}</td>
                  <td className="px-5 py-3 text-xs">{e.entityType}</td>
                  <td className="px-5 py-3 font-medium">{e.action}</td>
                  <td className="px-5 py-3 font-mono text-xs text-slate-500">
                    {e.actorId ? shortHash(e.actorId) : 'system'}
                  </td>
                  <td className="px-5 py-3 font-mono text-xs text-slate-500" title={e.hash}>
                    {shortHash(e.hash)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pagination && (
        <PaginationControl page={pagination.page} totalPages={pagination.totalPages} onChange={setPage} />
      )}
    </div>
  );
}