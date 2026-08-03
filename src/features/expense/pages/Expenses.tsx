import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Pagination } from '@/shared/ui/Pagination';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import { EXPENSE_CATEGORY_LABELS, type Expense } from '@/shared/types';
import * as expenseApi from '../api/expense.api';
import { ExpenseFormDrawer } from './ExpenseFormDrawer';

const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export const Expenses: React.FC = () => {
  const activeBranchId = useSessionStore((s) => s.activeBranchId);
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['expenses', activeBranchId, page],
    queryFn: () => expenseApi.listExpenses({ branchId: activeBranchId ?? undefined, page, limit: 20 }),
  });

  const columns: Column<Expense>[] = [
    { key: 'date', header: 'Date', render: (e) => new Date(e.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) },
    { key: 'category', header: 'Category', render: (e) => <Badge tone="slate">{EXPENSE_CATEGORY_LABELS[e.category]}</Badge> },
    { key: 'description', header: 'Description', render: (e) => e.description },
    { key: 'amount', header: 'Amount', render: (e) => currency(e.amount) },
  ];

  const total = data?.docs.reduce((s, e) => s + e.amount, 0) ?? 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Expenses"
        subtitle="Manual expense recording by category"
        actions={<Button icon={Plus} onClick={() => setShowForm(true)}>Record Expense</Button>}
      />

      {data && data.docs.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-3.5 flex justify-between text-sm">
          <span className="text-slate-500">This page's total</span>
          <span className="font-bold text-slate-800">{currency(total)}</span>
        </div>
      )}

      <DataTable
        columns={columns}
        data={data?.docs ?? []}
        rowKey={(e) => e._id}
        loading={isLoading}
        emptyTitle="No expenses recorded"
        emptyMessage="Record your first expense to start tracking overhead."
      />
      {data && <Pagination currentPage={data.currentPage} totalPages={data.totalPages} total={data.total} pageLimit={data.pageLimit} onPageChange={setPage} />}

      {showForm && <ExpenseFormDrawer onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); refetch(); }} />}
    </div>
  );
};

export default Expenses;
