import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { IndianRupee, TrendingUp, AlertTriangle, CalendarClock, Receipt, ShoppingCart, Pill, Users } from 'lucide-react';
import { getDashboard } from '../../reports/api/report.api';
import { KpiCard } from '@/shared/ui';
import { useSessionStore } from '@/features/auth/store/sessionStore';

const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const activeBranchId = useSessionStore((s) => s.activeBranchId);
  const currentUser = useSessionStore((s) => s.currentUser);

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard', activeBranchId],
    queryFn: () => getDashboard(activeBranchId ?? undefined),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-extrabold tracking-tight text-slate-800">
            Welcome back{currentUser ? `, ${currentUser.name.split(' ')[0]}` : ''}
          </h1>
          <p className="hidden sm:block text-[13px] text-slate-400 mt-1">Here's how the pharmacy is doing today.</p>
        </div>
        <button
          onClick={() => navigate('/billing')}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-all shadow-md shadow-indigo-600/10"
        >
          <ShoppingCart className="h-4 w-4" />
          New Sale
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <KpiCard
          icon={IndianRupee}
          gradient
          value={isLoading ? '—' : currency(data?.todaysSales ?? 0)}
          label="Today's Sales"
          sub={`${data?.todaysInvoiceCount ?? 0} invoices`}
        />
        <KpiCard
          icon={TrendingUp}
          chipClass="bg-emerald-50 text-emerald-600"
          value={isLoading ? '—' : currency(data?.todaysProfit ?? 0)}
          label="Today's Profit"
          sub="Gross margin, today"
        />
        <KpiCard
          icon={Receipt}
          chipClass="bg-amber-50 text-amber-600"
          value={isLoading ? '—' : currency(data?.pendingDues.total ?? 0)}
          label="Pending Dues"
          sub={`${data?.pendingDues.count ?? 0} customers owe`}
        />
        <KpiCard
          icon={AlertTriangle}
          chipClass="bg-rose-50 text-rose-600"
          value={isLoading ? '—' : String(data?.lowStockCount ?? 0)}
          label="Low Stock Items"
          sub="At or below threshold"
        />
        <KpiCard
          icon={CalendarClock}
          chipClass="bg-purple-50 text-purple-600"
          value={isLoading ? '—' : String(data?.expiringStockCount ?? 0)}
          label="Expiring Batches"
          sub="Within alert window"
        />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
        <h2 className="text-sm font-bold text-slate-800 mb-3">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <QuickAction icon={ShoppingCart} label="New Sale" onClick={() => navigate('/billing')} />
          <QuickAction icon={Pill} label="Add Medicine" onClick={() => navigate('/medicines')} />
          <QuickAction icon={Users} label="Customers" onClick={() => navigate('/customers')} />
          <QuickAction icon={Receipt} label="Pending Dues" onClick={() => navigate('/customers?tab=dues')} />
        </div>
      </div>
    </div>
  );
};

const QuickAction: React.FC<{ icon: React.ComponentType<{ className?: string }>; label: string; onClick: () => void }> = ({
  icon: Icon,
  label,
  onClick,
}) => (
  <button
    onClick={onClick}
    className="flex flex-col items-center gap-2 p-4 rounded-xl border border-slate-200 hover:border-indigo-200 hover:bg-indigo-50/40 transition-colors"
  >
    <span className="h-9 w-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
      <Icon className="h-4.5 w-4.5" />
    </span>
    <span className="text-xs font-semibold text-slate-600">{label}</span>
  </button>
);

export default Dashboard;
