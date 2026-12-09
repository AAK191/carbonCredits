import { useState } from 'react';
import toast from 'react-hot-toast';
import { adminService } from '../../services/adminService';
import { useQuery } from '../../hooks/useQuery';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination as PaginationControl } from '../../components/common/Pagination';
import { formatDate } from '../../utils/format';

export interface AdminUsersPageProps {
  role: 'BUYER' | 'AUDITOR';
}

const APPROVAL_STATUSES = ['', 'PENDING', 'APPROVED', 'REJECTED'];

export default function AdminUsersPage({ role }: AdminUsersPageProps) {
  const [approval, setApproval] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);

  const { data, loading } = useQuery(
    () =>
      adminService.users({
        role,
        page,
        limit: 10,
        search: search.trim() || undefined,
        approvalStatus: approval || undefined,
      }),
    [role, page, search, approval, refresh],
    (message) => toast.error(message)
  );

  const users = data?.users ?? null;
  const pagination = data?.pagination ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{role === 'AUDITOR' ? 'Auditors' : 'Buyers'}</h1>
          <p className="text-sm text-slate-500">
            Manage {role.toLowerCase()} accounts, approval status, and access.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name or email..."
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
          />
          <select
            value={approval}
            onChange={(e) => {
              setApproval(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
          >
            {APPROVAL_STATUSES.map((status) => (
              <option key={status || 'ALL'} value={status}>
                {status ? status.toLowerCase() : 'All approvals'}
              </option>
            ))}
          </select>
          <Button onClick={() => setRefresh((n) => n + 1)}>Refresh</Button>
        </div>
      </div>

      {loading && !users && <div className="h-48 animate-pulse rounded-2xl bg-slate-200/60" />}
      {users && users.length === 0 && <EmptyState title={`No ${role.toLowerCase()}s match these filters`} />}

      {users && users.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-5 py-3 font-medium">Email</th>
                <th className="px-5 py-3 font-medium">Approval</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((user) => (
                <tr key={user._id}>
                  <td className="px-5 py-3 font-medium">{user.name}</td>
                  <td className="px-5 py-3 text-slate-600">{user.email}</td>
                  <td className="px-5 py-3">
                    <Badge>{user.approvalStatus ?? 'APPROVED'}</Badge>
                  </td>
                  <td className="px-5 py-3 text-slate-600">
                    {user.isActive === false ? 'Inactive' : 'Active'}
                  </td>
                  <td className="px-5 py-3 text-slate-600">{formatDate(user.createdAt)}</td>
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