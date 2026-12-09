import { useState } from 'react';
import toast from 'react-hot-toast';
import { adminService } from '../../services/adminService';
import { useQuery } from '../../hooks/useQuery';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination as PaginationControl } from '../../components/common/Pagination';

export default function AdminCompaniesPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);

  const { data, loading } = useQuery(
    () =>
      adminService.companies({
        page,
        limit: 10,
        search: search.trim() || undefined,
      }),
    [page, search, refresh],
    (message) => toast.error(message)
  );

  const companies = data?.companies ?? null;
  const pagination = data?.pagination ?? null;

  const triggerRefresh = () => setRefresh((n) => n + 1);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Companies</h1>
          <p className="text-sm text-slate-500">Registered company profiles and sector details.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search companies..."
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
          />
          <Button onClick={triggerRefresh}>Refresh</Button>
        </div>
      </div>

      {loading && !companies && <div className="h-48 animate-pulse rounded-2xl bg-slate-200/60" />}
      {companies && companies.length === 0 && <EmptyState title="No companies match your search" />}

      {companies && companies.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">Company</th>
                <th className="px-5 py-3 font-medium">Sector</th>
                <th className="px-5 py-3 font-medium">Location</th>
                <th className="px-5 py-3 font-medium">Registration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {companies.map((company) => (
                <tr key={company._id}>
                  <td className="px-5 py-3 font-medium">{company.companyName}</td>
                  <td className="px-5 py-3">
                    <Badge>{company.sector}</Badge>
                  </td>
                  <td className="px-5 py-3 text-slate-600">
                    {[company.district, company.state].filter(Boolean).join(', ')}
                  </td>
                  <td className="px-5 py-3 font-mono text-xs text-slate-600">
                    {company.registrationNumber}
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