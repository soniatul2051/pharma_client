import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  LogIn, Pencil, Power, ArrowRight, RefreshCw, Loader2, AlertCircle,
  MapPin, Phone, TrendingUp, TrendingDown, Wallet, Receipt, Users, Package,
} from 'lucide-react';
import type { Branch } from '@/shared/types';
import * as branchApi from '../api/branch.api';

const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
const getInitials = (name = '') => name.split(' ').map((w) => w[0]).join('').toUpperCase().slice(0, 2) || 'B';

const PERIODS = [
  { key: '7d', label: '7 Days', days: 7 },
  { key: '30d', label: '30 Days', days: 30 },
  { key: '90d', label: '90 Days', days: 90 },
  { key: '1y', label: '1 Year', days: 365 },
] as const;

function periodToDates(days: number) {
  const to = new Date();
  const from = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  return { from: from.toISOString(), to: to.toISOString() };
}

function KpiCard({ label, value, sub, icon, tone }: { label: string; value: string; sub?: string; icon: React.ReactNode; tone: string }) {
  return (
    <div className="rounded-xl border p-3.5" style={{ borderColor: 'var(--border-soft)', background: 'var(--surface)' }}>
      <div className="flex items-center gap-1.5 mb-1.5" style={{ color: tone }}>
        {icon}
        <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--faint)' }}>{label}</p>
      </div>
      <p className="text-lg font-extrabold" style={{ color: 'var(--body)' }}>{value}</p>
      {sub && <p className="text-[10px] mt-0.5" style={{ color: 'var(--faint)' }}>{sub}</p>}
    </div>
  );
}

interface Props {
  branch: Branch;
  isMain: boolean;
  isCurrent: boolean;
  isOwner: boolean;
  switching: boolean;
  onEnter: () => void;
  onEdit: () => void;
  onToggleActive: () => void;
  togglingActive: boolean;
}

/** Mirrors the reference app's BranchSummaryPanel: identity header, Enter/
 *  Edit/Activate actions, period selector, KPI grid. Real numbers from this
 *  branch's own invoices/expenses/stock (branch.controller.ts:getBranchAnalytics)
 *  rather than the reference's Chart.js revenue/cashflow/jobsheet charts —
 *  same data shape, presented as KPI cards instead of line/bar/doughnut charts. */
export const BranchSummaryPanel: React.FC<Props> = ({
  branch, isMain, isCurrent, isOwner, switching, onEnter, onEdit, onToggleActive, togglingActive,
}) => {
  const [periodKey, setPeriodKey] = useState<(typeof PERIODS)[number]['key']>('30d');
  const period = PERIODS.find((p) => p.key === periodKey)!;
  const dates = periodToDates(period.days);

  const { data: analytics, isLoading, isError, refetch } = useQuery({
    queryKey: ['branch-analytics', branch._id, periodKey],
    queryFn: () => branchApi.getBranchAnalytics(branch._id, dates),
    staleTime: 2 * 60_000,
  });

  const addr = [branch.address?.addressLine, branch.address?.city, branch.address?.state, branch.address?.country]
    .filter(Boolean)
    .join(', ');

  return (
    <div className="space-y-4">
      {/* Header card */}
      <div className="rounded-2xl border p-5" style={{ borderColor: 'var(--border-soft)', background: 'var(--surface)' }}>
        <div className="flex flex-col sm:flex-row sm:items-start gap-4 justify-between">
          <div className="flex items-center gap-3.5">
            {branch.logoUrl ? (
              <img src={branch.logoUrl} alt={branch.name} className="h-14 w-14 rounded-2xl object-cover border shrink-0" style={{ borderColor: 'var(--border-soft)' }} />
            ) : (
              <div className="h-14 w-14 rounded-2xl flex items-center justify-center text-white text-xl font-bold shrink-0" style={{ background: 'linear-gradient(135deg, var(--indigo-600), #4338ca)' }}>
                {getInitials(branch.name)}
              </div>
            )}
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-bold" style={{ color: 'var(--body)' }}>{branch.name}</h2>
                {isMain && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: 'var(--indigo-tint)', color: 'var(--indigo-600)' }}>
                    Main Branch
                  </span>
                )}
                <span
                  className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full"
                  style={{ background: branch.isActive ? 'rgba(16,185,129,0.12)' : 'var(--subtle)', color: branch.isActive ? '#059669' : 'var(--faint)' }}
                >
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: branch.isActive ? '#059669' : 'var(--faint)' }} />
                  {branch.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              {addr && (
                <p className="flex items-center gap-1 text-xs mt-1" style={{ color: 'var(--faint)' }}>
                  <MapPin className="h-3 w-3" /> {addr}
                </p>
              )}
              {branch.phone && (
                <p className="flex items-center gap-1 text-xs mt-1" style={{ color: 'var(--faint)' }}>
                  <Phone className="h-3 w-3" /> {branch.phone}
                </p>
              )}
            </div>
          </div>

          {isOwner && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {isCurrent ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold" style={{ background: 'rgba(16,185,129,0.12)', color: '#059669' }}>
                  <ArrowRight className="h-3.5 w-3.5" /> Current
                </span>
              ) : branch.isActive ? (
                <button
                  onClick={onEnter}
                  disabled={switching}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white disabled:opacity-60"
                  style={{ background: 'var(--indigo-600)' }}
                >
                  {switching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <LogIn className="h-3.5 w-3.5" />}
                  Enter
                </button>
              ) : null}
              <button
                onClick={onEdit}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold"
                style={{ borderColor: 'var(--border-soft)', color: 'var(--label)' }}
              >
                <Pencil className="h-3.5 w-3.5" /> Edit
              </button>
              {!isMain && (
                <button
                  onClick={onToggleActive}
                  disabled={togglingActive}
                  title={branch.isActive ? 'Deactivate' : 'Activate'}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold disabled:opacity-60"
                  style={{ background: branch.isActive ? 'rgba(217,119,6,0.12)' : 'rgba(16,185,129,0.12)', color: branch.isActive ? '#d97706' : '#059669' }}
                >
                  {togglingActive ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Power className="h-3.5 w-3.5" />}
                  {branch.isActive ? 'Deactivate' : 'Activate'}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Period selector */}
        <div className="flex items-center gap-1.5 mt-4 pt-4 border-t overflow-x-auto" style={{ borderColor: 'var(--border-faint)' }}>
          <p className="text-[10px] font-bold uppercase tracking-wider mr-1 shrink-0" style={{ color: 'var(--faint)' }}>Period</p>
          {PERIODS.map((p) => (
            <button
              key={p.key}
              onClick={() => setPeriodKey(p.key)}
              className="px-3 py-1.5 rounded-lg text-[11px] font-bold shrink-0"
              style={{ background: periodKey === p.key ? 'var(--indigo-600)' : 'var(--subtle)', color: periodKey === p.key ? '#fff' : 'var(--label)' }}
            >
              {p.label}
            </button>
          ))}
          <button onClick={() => refetch()} className="ml-2 h-7 w-7 flex items-center justify-center rounded-lg border shrink-0" style={{ borderColor: 'var(--border-soft)', color: 'var(--faint)' }}>
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {isLoading && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => <div key={i} className="h-20 rounded-xl animate-pulse" style={{ background: 'var(--subtle)' }} />)}
        </div>
      )}

      {isError && (
        <div className="flex items-center gap-2 p-4 rounded-xl text-sm" style={{ background: 'rgba(217,119,6,0.1)', color: '#d97706' }}>
          <AlertCircle className="h-4 w-4" /> Failed to load analytics.
          <button onClick={() => refetch()} className="ml-auto text-xs font-bold underline">Retry</button>
        </div>
      )}

      {analytics && !isLoading && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <KpiCard label="Revenue" value={currency(analytics.revenue)} sub={`${analytics.invoiceCount} invoices`} icon={<TrendingUp className="h-3.5 w-3.5" />} tone="var(--indigo-600)" />
            <KpiCard label="Gross Profit" value={currency(analytics.grossProfit)} sub="Revenue − COGS" icon={<Wallet className="h-3.5 w-3.5" />} tone="#059669" />
            <KpiCard label="Pending Dues" value={currency(analytics.pendingDues.total)} sub={`${analytics.pendingDues.count} customers`} icon={<TrendingDown className="h-3.5 w-3.5" />} tone="#d97706" />
            <KpiCard label="Expenses" value={currency(analytics.totalExpenses)} sub="This period" icon={<TrendingDown className="h-3.5 w-3.5" />} tone="#d97706" />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <KpiCard label="Avg Bill Value" value={currency(analytics.avgBillValue)} icon={<Receipt className="h-3.5 w-3.5" />} tone="#0891b2" />
            <KpiCard label="Customers" value={String(analytics.customerCount)} sub="Billed this period" icon={<Users className="h-3.5 w-3.5" />} tone="#db2777" />
            <KpiCard label="Low Stock" value={String(analytics.lowStockCount)} icon={<Package className="h-3.5 w-3.5" />} tone="#ea6c00" />
            <KpiCard label="Expiring Batches" value={String(analytics.expiringStockCount)} icon={<Package className="h-3.5 w-3.5" />} tone="#ea6c00" />
          </div>

          <div className="rounded-xl border p-4 flex items-center gap-3" style={{ borderColor: 'var(--border-soft)', background: analytics.netCashflow >= 0 ? 'rgba(16,185,129,0.08)' : 'rgba(217,119,6,0.08)' }}>
            <div className="h-8 w-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: analytics.netCashflow >= 0 ? 'rgba(16,185,129,0.15)' : 'rgba(217,119,6,0.15)', color: analytics.netCashflow >= 0 ? '#059669' : '#d97706' }}>
              <Wallet className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--faint)' }}>Net Cashflow (Revenue − Expenses)</p>
              <p className="text-sm font-extrabold" style={{ color: analytics.netCashflow >= 0 ? '#059669' : '#d97706' }}>
                {analytics.netCashflow < 0 ? '-' : ''}{currency(Math.abs(analytics.netCashflow))}
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default BranchSummaryPanel;
