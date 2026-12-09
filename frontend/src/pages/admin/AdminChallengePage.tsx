import { useState } from 'react';
import toast from 'react-hot-toast';
import { adminService } from '../../services/adminService';
import { useQuery } from '../../hooks/useQuery';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination as PaginationControl } from '../../components/common/Pagination';

export default function AdminChallengePage() {
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);

  const { data, loading } = useQuery(
    () => adminService.challenges({ page, limit: 10 }),
    [page, refresh],
    (message) => toast.error(message)
  );

  const challenges = data?.challenges ?? null;
  const pagination = data?.pagination ?? null;

  const triggerRefresh = () => setRefresh((n) => n + 1);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Challenges</h1>
          <p className="text-sm text-slate-500">Manage sector challenges available to companies.</p>
        </div>
        <Button onClick={triggerRefresh}>Refresh</Button>
      </div>

      {loading && !challenges && <div className="h-48 animate-pulse rounded-2xl bg-slate-200/60" />}
      {challenges && challenges.length === 0 && <EmptyState title="No challenges found" />}

      {challenges && challenges.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">Code</th>
                <th className="px-5 py-3 font-medium">Title</th>
                <th className="px-5 py-3 font-medium">Category</th>
                <th className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {challenges.map((challenge) => (
                <tr key={challenge._id}>
                  <td className="px-5 py-3 font-mono text-xs">{challenge.code}</td>
                  <td className="px-5 py-3 font-medium">{challenge.title}</td>
                  <td className="px-5 py-3 text-slate-600">{challenge.category}</td>
                  <td className="px-5 py-3">
                    <Badge tone={challenge.isActive ? 'emerald' : 'slate'}>
                      {challenge.isActive ? 'Active' : 'Inactive'}
                    </Badge>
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