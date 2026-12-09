import { useState } from 'react';
import toast from 'react-hot-toast';
import { adminService } from '../../services/adminService';
import { useQuery } from '../../hooks/useQuery';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination as PaginationControl } from '../../components/common/Pagination';
import { formatDate } from '../../utils/format';

export default function AdminTransactionsPage() {
  const [page, setPage] = useState(1);

  const { data, loading } = useQuery(
    () => adminService.transactions({ page, limit: 10 }),
    [page],
    (message) => toast.error(message)
  );

  const transactions = data?.transactions ?? null;
  const pagination = data?.pagination ?? null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Simulated Transactions</h1>
        <p className="text-sm text-slate-500">All simulated carbon-credit purchases across the marketplace.</p>
      </div>

      {loading && !transactions && <div className="h-48 animate-pulse rounded-2xl bg-slate-200/60" />}
      {transactions && transactions.length === 0 && <EmptyState title="No transactions recorded yet" />}

      {transactions && transactions.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">Project</th>
                <th className="px-5 py-3 font-medium">Buyer</th>
                <th className="px-5 py-3 font-medium">Quantity</th>
                <th className="px-5 py-3 font-medium">Total Amount</th>
                <th className="px-5 py-3 font-medium">Date</th>
                <th className="px-5 py-3 font-medium">Label</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactions.map((tx) => (
                <tr key={tx._id}>
                  <td className="px-5 py-3 font-medium">{tx.listingSnapshot?.projectName ?? tx._id}</td>
                  <td className="px-5 py-3 text-slate-600">{tx.buyerSnapshot?.name ?? '—'}</td>
                  <td className="px-5 py-3 font-mono text-xs">{tx.quantity}</td>
                  <td className="px-5 py-3 font-mono text-xs">{tx.totalAmount}</td>
                  <td className="px-5 py-3 text-slate-600">{formatDate(tx.createdAt)}</td>
                  <td className="px-5 py-3">
                    <Badge>SIMULATED</Badge>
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