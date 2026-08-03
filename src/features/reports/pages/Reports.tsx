import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PageHeader } from '@/shared/ui/PageHeader';
import { FormField, Input } from '@/shared/ui/Field';
import { Button } from '@/shared/ui/Button';
import { KpiCard } from '@/shared/ui/KpiCard';
import { IndianRupee, TrendingUp, TrendingDown, Receipt } from 'lucide-react';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import { EXPENSE_CATEGORY_LABELS, type ExpenseCategory } from '@/shared/types';
import { firstOfMonth, today, endOfDayISO } from '@/shared/lib/dates';
import * as reportApi from '../api/report.api';

const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

export const Reports: React.FC = () => {
  const activeBranchId = useSessionStore((s) => s.activeBranchId);
  const [from, setFrom] = useState(firstOfMonth());
  const [to, setTo] = useState(today());
  const [appliedRange, setAppliedRange] = useState({ from: firstOfMonth(), to: today() });

  const { data, isLoading } = useQuery({
    queryKey: ['profit-loss', activeBranchId, appliedRange],
    queryFn: () => reportApi.getProfitAndLoss({ branchId: activeBranchId ?? undefined, from: appliedRange.from, to: endOfDayISO(appliedRange.to) }),
  });

  return (
    <div className="space-y-5">
      <PageHeader title="Reports" subtitle="Profit & Loss for any date range" />

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex flex-wrap items-end gap-3">
        <FormField label="From">
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </FormField>
        <FormField label="To">
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </FormField>
        <Button size="sm" onClick={() => setAppliedRange({ from, to })}>Apply</Button>
      </div>

      {isLoading || !data ? (
        <div className="text-sm text-slate-400 text-center py-10">Loading…</div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard icon={IndianRupee} gradient value={currency(data.revenue)} label="Revenue" sub={`${data.invoiceCount} invoices`} />
            <KpiCard icon={TrendingUp} chipClass="bg-emerald-50 text-emerald-600" value={currency(data.grossProfit)} label="Gross Profit" sub={`COGS ${currency(data.cogs)}`} />
            <KpiCard icon={TrendingDown} chipClass="bg-rose-50 text-rose-600" value={currency(data.totalExpenses)} label="Total Expenses" sub="For selected period" />
            <KpiCard icon={Receipt} chipClass={data.netProfit >= 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'} value={currency(data.netProfit)} label="Net Profit" sub="Gross profit − expenses" />
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <h3 className="text-sm font-bold text-slate-800 mb-3">Expenses by Category</h3>
            {Object.keys(data.expensesByCategory).length === 0 ? (
              <p className="text-xs text-slate-400">No expenses recorded in this period.</p>
            ) : (
              <div className="space-y-2">
                {Object.entries(data.expensesByCategory).map(([cat, amount]) => (
                  <div key={cat} className="flex items-center justify-between text-sm">
                    <span className="text-slate-600">{EXPENSE_CATEGORY_LABELS[cat as ExpenseCategory] ?? cat}</span>
                    <span className="font-semibold text-slate-800">{currency(amount)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default Reports;
