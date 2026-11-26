import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  IndianRupee,
  TrendingUp,
  AlertTriangle,
  CalendarClock,
  Receipt,
  ShoppingCart,
  Pill,
  Users,
  Sparkles,
  Send,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { getDashboard } from '../../reports/api/report.api';
import * as aiApi from '../../ai-assistant/api/ai.api';
import { KpiCard } from '@/shared/ui';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { useSessionStore, useIsFeatureEnabled } from '@/features/auth/store/sessionStore';

const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

const QUICK_PROMPTS = [
  'Which medicines are low on stock?',
  'Show top selling medicines in last 30 days',
  'Total pending dues from customers',
];

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const activeBranchId = useSessionStore((s) => s.activeBranchId);
  const currentUser = useSessionStore((s) => s.currentUser);
  const branchId = activeBranchId ?? undefined;

  const billingEnabled = useIsFeatureEnabled('retail_billing');
  const medicinesEnabled = useIsFeatureEnabled('medicine_management');
  const inventoryEnabled = useIsFeatureEnabled('inventory_management');
  const customersEnabled = useIsFeatureEnabled('customer_management');
  const aiEnabled = useIsFeatureEnabled('ai_business_assistant');
  const aiNlEnabled = useIsFeatureEnabled('ai_nl_reports');

  const [aiQuestion, setAiQuestion] = useState('');
  const [aiAnswer, setAiAnswer] = useState<aiApi.NlReportResponse | null>(null);
  const [aiAsking, setAiAsking] = useState(false);
  const [aiAskError, setAiAskError] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard', activeBranchId],
    queryFn: () => getDashboard(branchId),
  });

  const {
    data: pulse,
    isLoading: pulseLoading,
    error: pulseError,
  } = useQuery({
    queryKey: ['ai-pulse', branchId],
    queryFn: () => aiApi.askBusinessAssistant({ period: 'weekly', branchId }),
    enabled: aiEnabled,
    retry: false,
  });

  const handleAskAi = async (promptText?: string) => {
    const q = (promptText ?? aiQuestion).trim();
    if (!q || aiAsking) return;
    setAiQuestion(q);
    setAiAsking(true);
    setAiAskError(null);
    try {
      const res = await aiApi.runNlReport({ question: q, branchId });
      setAiAnswer(res);
    } catch (err) {
      setAiAskError(apiErrorMessage(err, 'Could not run AI report.'));
    } finally {
      setAiAsking(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-extrabold tracking-tight text-slate-800">
            Welcome back{currentUser ? `, ${currentUser.name.split(' ')[0]}` : ''}
          </h1>
          <p className="hidden sm:block text-[13px] text-slate-400 mt-1">Here's how the pharmacy is doing today.</p>
        </div>
        {billingEnabled && (
          <button
            onClick={() => navigate('/billing')}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-all shadow-md shadow-indigo-600/10"
          >
            <ShoppingCart className="h-4 w-4" />
            New Sale
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {billingEnabled && (
          <>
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
          </>
        )}
        {customersEnabled && (
          <KpiCard
            icon={Receipt}
            chipClass="bg-amber-50 text-amber-600"
            value={isLoading ? '—' : currency(data?.pendingDues.total ?? 0)}
            label="Pending Dues"
            sub={`${data?.pendingDues.count ?? 0} customers owe`}
          />
        )}
        {inventoryEnabled && (
          <>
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
          </>
        )}
      </div>

      {aiEnabled && (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="h-9 w-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <Sparkles className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-800">AI Business Assistant</h2>
              <p className="text-xs text-slate-400">Weekly business pulse & instant answers</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/ai-assistant')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            Open Full Assistant <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-3.5 text-xs sm:text-sm text-slate-700">
          {pulseLoading ? (
            <span className="inline-flex items-center gap-2 text-slate-500">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" />
              Analyzing pharmacy metrics…
            </span>
          ) : pulseError ? (
            <span className="text-amber-700">{apiErrorMessage(pulseError)}</span>
          ) : (
            <p className="leading-relaxed">{pulse?.reply || 'No summary available yet.'}</p>
          )}
        </div>

        {aiNlEnabled && (
        <div className="space-y-2.5">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={aiQuestion}
              onChange={(e) => setAiQuestion(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAskAi()}
              placeholder="Ask AI about sales, low stock, pending dues…"
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-sm text-slate-700 placeholder-slate-400 outline-none focus:border-indigo-400 focus:bg-white"
            />
            <button
              type="button"
              onClick={() => handleAskAi()}
              disabled={aiAsking || !aiQuestion.trim()}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white transition-colors shrink-0"
            >
              {aiAsking ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              {aiAsking ? 'Asking…' : 'Ask AI'}
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => handleAskAi(prompt)}
                className="rounded-full border border-slate-200 bg-slate-50 hover:border-indigo-200 hover:bg-indigo-50/50 px-2.5 py-1 text-[11px] font-medium text-slate-600 transition-colors"
              >
                {prompt}
              </button>
            ))}
          </div>

          {aiAskError && (
            <p className="text-xs text-rose-600">{aiAskError}</p>
          )}

          {aiAnswer && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 space-y-2">
              <div className="text-xs font-semibold text-slate-700">{aiAnswer.plan.explanation}</div>
              {aiAnswer.rows.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-left text-[10.5px] uppercase text-slate-400">
                        {Object.keys(aiAnswer.rows[0]).map((col) => (
                          <th key={col} className="py-1.5 pr-3 font-semibold">{col}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {aiAnswer.rows.slice(0, 5).map((row, idx) => (
                        <tr key={idx}>
                          {Object.keys(aiAnswer.rows[0]).map((col) => (
                            <td key={col} className="py-1.5 pr-3 text-slate-700">
                              {String(row[col] ?? '—')}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-xs text-slate-500">No matching records found.</p>
              )}
            </div>
          )}
        </div>
        )}
      </div>
      )}

      {(billingEnabled || medicinesEnabled || customersEnabled) && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <h2 className="text-sm font-bold text-slate-800 mb-3">Quick Actions</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {billingEnabled && <QuickAction icon={ShoppingCart} label="New Sale" onClick={() => navigate('/billing')} />}
            {medicinesEnabled && <QuickAction icon={Pill} label="Add Medicine" onClick={() => navigate('/medicines')} />}
            {customersEnabled && <QuickAction icon={Users} label="Customers" onClick={() => navigate('/customers')} />}
            {customersEnabled && <QuickAction icon={Receipt} label="Pending Dues" onClick={() => navigate('/customers?tab=dues')} />}
          </div>
        </div>
      )}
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
