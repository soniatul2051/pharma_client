import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Sparkles, ShoppingCart, AlertTriangle, TrendingUp, Send, CheckCircle2, FileText, CreditCard, Activity } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { KpiCard } from '@/shared/ui/KpiCard';
import { Input, Select } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import * as branchApi from '@/features/branch/api/branch.api';
import * as supplierApi from '@/features/supplier/api/supplier.api';
import * as medicineApi from '@/features/medicine/api/medicine.api';
import * as aiApi from '../api/ai.api';

type Tab = 'assistant' | 'purchase' | 'expiry' | 'forecast';

const NL_EXAMPLES = [
  'Show top selling medicines in last 30 days',
  'Which medicines are low on stock?',
  'Find pending amount customers and unpaid invoices',
  'Branch performance last 30 days',
];

const formatColLabel = (key: string) =>
  key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());

const CURRENCY_KEYS = new Set([
  'totalPendingAmount',
  'totalDue',
  'pendingAmount',
  'creditLimit',
  'revenue',
  'totalRevenue',
  'avgBillValue',
  'expenses',
  'estimatedOperatingSurplus',
]);

const formatCellValue = (key: string, val: unknown) => {
  if (val == null || val === '') return '—';
  if (typeof val === 'number' && CURRENCY_KEYS.has(key)) {
    return `₹${val.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
  }
  return String(val);
};

export function AiAssistant() {
  const qc = useQueryClient();
  const activeBranchId = useSessionStore((s) => s.activeBranchId);
  const [tab, setTab] = useState<Tab>('assistant');
  const [question, setQuestion] = useState('');
  const [nlResult, setNlResult] = useState<aiApi.NlReportResponse | null>(null);
  const [nlLoading, setNlLoading] = useState(false);

  const [selectedMeds, setSelectedMeds] = useState<Record<string, boolean>>({});
  const [supplierId, setSupplierId] = useState('');
  const [creatingPo, setCreatingPo] = useState(false);

  const [forecastMedId, setForecastMedId] = useState('');
  const [granularity, setGranularity] = useState<'weekly' | 'monthly'>('weekly');

  const { data: branches } = useQuery({ queryKey: ['branches'], queryFn: branchApi.listBranches });
  const { data: suppliers } = useQuery({ queryKey: ['suppliers'], queryFn: () => supplierApi.listSuppliers({}) });
  const { data: medicines } = useQuery({
    queryKey: ['medicines-mini'],
    queryFn: () => medicineApi.listMedicines({ limit: 100 }),
  });

  const branchId = activeBranchId || branches?.[0]?._id;

  const { data: usage } = useQuery({
    queryKey: ['ai-usage'],
    queryFn: aiApi.getAiUsage,
    retry: false,
  });

  const { data: pulse, isLoading: pulseLoading, error: pulseError } = useQuery({
    queryKey: ['ai-pulse', branchId],
    queryFn: () => aiApi.askBusinessAssistant({ period: 'weekly', branchId }),
    enabled: tab === 'assistant',
    retry: false,
  });

  const { data: purchaseData, isLoading: purchaseLoading, error: purchaseError } = useQuery({
    queryKey: ['ai-purchase', branchId],
    queryFn: () => aiApi.getPurchaseAssistant({ branchId }),
    enabled: tab === 'purchase',
    retry: false,
  });

  const { data: expiryData, isLoading: expiryLoading, error: expiryError } = useQuery({
    queryKey: ['ai-expiry', branchId],
    queryFn: () => aiApi.getExpiryRisk({ branchId, horizonDays: 120 }),
    enabled: tab === 'expiry',
    retry: false,
  });

  const { data: forecastData, isLoading: forecastLoading, error: forecastError } = useQuery({
    queryKey: ['ai-forecast', branchId, forecastMedId, granularity],
    queryFn: () =>
      aiApi.getDemandForecast({
        branchId,
        medicineId: forecastMedId || undefined,
        granularity,
        horizonPeriods: 4,
      }),
    enabled: tab === 'forecast',
    retry: false,
  });

  const activeTabError =
    tab === 'assistant'
      ? pulseError
      : tab === 'purchase'
        ? purchaseError
        : tab === 'expiry'
          ? expiryError
          : forecastError;
  const activeErrorMsg = activeTabError ? apiErrorMessage(activeTabError) : null;

  const runNl = async (qText?: string) => {
    const q = (qText ?? question).trim();
    if (!q) return;
    setQuestion(q);
    setNlLoading(true);
    try {
      const res = await aiApi.runNlReport({ question: q, branchId });
      setNlResult(res);
      qc.invalidateQueries({ queryKey: ['ai-usage'] });
    } catch (e) {
      toast.error(apiErrorMessage(e));
    } finally {
      setNlLoading(false);
    }
  };

  const handleCreateDraftPo = async () => {
    const chosen = (purchaseData?.suggestions ?? []).filter((s) => selectedMeds[s.medicineId]);
    if (chosen.length === 0) {
      toast.error('Select at least one medicine to create a draft PO.');
      return;
    }
    const targetSupplier = supplierId || chosen[0]?.suggestedSupplier?._id || suppliers?.[0]?._id;
    if (!targetSupplier || !branchId) {
      toast.error('Select a branch and supplier.');
      return;
    }
    setCreatingPo(true);
    try {
      await aiApi.createDraftPo({
        branchId,
        supplierId: targetSupplier,
        items: chosen.map((c) => ({
          medicineId: c.medicineId,
          quantity: c.suggestedQty,
          rate: c.estimatedRate,
        })),
      });
      toast.success(`Draft Purchase Order created for ${chosen.length} items.`);
      setSelectedMeds({});
    } catch (e) {
      toast.error(apiErrorMessage(e));
    } finally {
      setCreatingPo(false);
    }
  };

  const purchaseCols: Column<aiApi.ReorderSuggestion>[] = [
    {
      key: 'select',
      header: '',
      render: (r) => (
        <input
          type="checkbox"
          checked={!!selectedMeds[r.medicineId]}
          onChange={(e) => setSelectedMeds((prev) => ({ ...prev, [r.medicineId]: e.target.checked }))}
        />
      ),
    },
    { key: 'medicineName', header: 'Medicine', render: (r) => <span className="font-semibold text-slate-900">{r.medicineName}</span> },
    { key: 'stock', header: 'Stock / ROP', render: (r) => `${r.currentStock} / ${r.reorderPoint} ${r.unit}` },
    { key: 'cover', header: 'Cover', render: (r) => `${r.daysOfCover}d` },
    { key: 'suggestedQty', header: 'Suggested Order', render: (r) => <span className="font-semibold text-indigo-600">{r.suggestedQty} {r.unit}</span> },
    {
      key: 'urgency',
      header: 'Urgency',
      render: (r) => (
        <Badge tone={r.urgency === 'critical' ? 'rose' : r.urgency === 'high' ? 'amber' : 'indigo'}>
          {r.urgency}
        </Badge>
      ),
    },
  ];

  const expiryCols: Column<aiApi.ExpiryRiskItem>[] = [
    { key: 'medicineName', header: 'Medicine', render: (r) => <span className="font-semibold text-slate-900">{r.medicineName}</span> },
    { key: 'batchNo', header: 'Batch', render: (r) => r.batchNo },
    { key: 'daysToExpiry', header: 'Expires In', render: (r) => `${r.daysToExpiry}d` },
    { key: 'projectedUnsoldQty', header: 'Est. Unsold', render: (r) => `${r.projectedUnsoldQty} / ${r.quantity}` },
    { key: 'atRiskValue', header: 'At-Risk Value', render: (r) => `₹${r.atRiskValue.toFixed(2)}` },
    {
      key: 'riskScore',
      header: 'Risk',
      render: (r) => <Badge tone={r.riskScore >= 70 ? 'rose' : r.riskScore >= 40 ? 'amber' : 'slate'}>{r.riskScore}/100</Badge>,
    },
    { key: 'recommendation', header: 'Action', render: (r) => r.recommendation.replace(/_/g, ' ') },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Business Assistant"
        subtitle="Deterministic inventory intelligence, statistical demand forecasts & RBAC-safe natural language reports"
        actions={
          usage ? (
            <Badge tone="indigo">
              AI Calls: {usage.usedThisMonth} / {usage.monthlyLimit || '∞'} ({usage.monthKey})
            </Badge>
          ) : null
        }
      />

      <div className="flex items-center gap-1.5 border-b border-slate-200 overflow-x-auto">
        {(
          [
            ['assistant', 'Assistant & NL Reports', Sparkles],
            ['purchase', 'Purchase Assistant', ShoppingCart],
            ['expiry', 'Expiry Risk', AlertTriangle],
            ['forecast', 'Demand Forecast', TrendingUp],
          ] as const
        ).map(([key, label, Icon]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold border-b-2 -mb-px whitespace-nowrap transition-colors ${
              tab === key ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {activeErrorMsg && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          <div className="flex items-center gap-2 font-medium">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
            <span>{activeErrorMsg}</span>
          </div>
          {/subscription|trial/i.test(activeErrorMsg) && (
            <Link
              to="/plans"
              className="rounded-lg bg-amber-600 px-3 py-1.5 font-semibold text-white hover:bg-amber-700 transition-colors shrink-0"
            >
              View Plans
            </Link>
          )}
        </div>
      )}

      {tab === 'assistant' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <KpiCard icon={TrendingUp} label="7d Revenue" value={`₹${(pulse?.metrics.revenue ?? 0).toFixed(0)}`} sub="Last 7 days" />
            <KpiCard icon={FileText} label="7d Invoices" value={String(pulse?.metrics.invoiceCount ?? 0)} sub="Billed invoices" />
            <KpiCard
              icon={CreditCard}
              label="Total Pending Dues"
              value={`₹${(pulse?.metrics.totalPendingDues ?? pulse?.metrics.newDues ?? 0).toFixed(0)}`}
              sub={
                pulse?.metrics.customersWithPendingDuesCount != null
                  ? `${pulse.metrics.customersWithPendingDuesCount} customer(s) · ${pulse.metrics.unpaidInvoiceCount ?? 0} unpaid`
                  : 'Pending receivables'
              }
            />
            <KpiCard icon={AlertTriangle} label="Expiring <= 60d" value={String(pulse?.metrics.batchesExpiringIn60d ?? 0)} sub="Batches at risk" />
          </div>

          <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4 text-sm text-slate-700">
            <div className="font-semibold text-indigo-900 mb-1">Weekly Business Pulse</div>
            {pulseLoading ? 'Analyzing business metrics…' : pulse?.reply}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="text-sm font-semibold text-slate-900">Ask Natural Language Business Report (Read-Only, RBAC-Scoped)</div>
            <div className="flex gap-2">
              <Input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="e.g. Top selling medicines in last 30 days"
                onKeyDown={(e) => e.key === 'Enter' && runNl()}
              />
              <Button onClick={() => runNl()} disabled={nlLoading}>
                <Send className="h-4 w-4 mr-1.5" />
                {nlLoading ? 'Running…' : 'Ask'}
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {NL_EXAMPLES.map((ex) => (
                <button
                  key={ex}
                  onClick={() => runNl(ex)}
                  className="text-xs px-2.5 py-1 rounded-full bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 transition-colors"
                >
                  {ex}
                </button>
              ))}
            </div>

            {nlResult && (
              <div className="pt-3 border-t border-slate-100 space-y-3">
                <div className="text-xs text-slate-500">
                  Intent: <span className="font-semibold text-slate-800">{nlResult.plan.intent}</span> · {nlResult.plan.explanation}
                </div>
                {Object.keys(nlResult.summary).length > 0 && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {Object.entries(nlResult.summary).map(([k, v]) => (
                      <div key={k} className="rounded-lg bg-slate-50 p-3">
                        <div className="text-[11px] uppercase text-slate-400">{formatColLabel(k)}</div>
                        <div className="text-base font-bold text-slate-900">{formatCellValue(k, v)}</div>
                      </div>
                    ))}
                  </div>
                )}
                {nlResult.rows.length > 0 && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          {Object.keys(nlResult.rows[0]).map((col) => (
                            <th key={col} className="py-2 pr-4 font-semibold">{formatColLabel(col)}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {nlResult.rows.map((row, idx) => (
                          <tr key={idx} className="border-b border-slate-100">
                            {Object.keys(nlResult.rows[0]).map((col) => (
                              <td key={col} className="py-2 pr-4 text-slate-700">{formatCellValue(col, row[col])}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'purchase' && (
        <div className="space-y-4">
          {purchaseData?.narration && (
            <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4 text-sm text-slate-700">
              {purchaseData.narration}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-3 justify-between">
            <Select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className="w-64">
              <option value="">Default / Auto Supplier</option>
              {(suppliers?.docs ?? []).map((s) => (
                <option key={s._id} value={s._id}>{s.name}</option>
              ))}
            </Select>
            <Button onClick={handleCreateDraftPo} disabled={creatingPo}>
              <CheckCircle2 className="h-4 w-4 mr-1.5" />
              {creatingPo ? 'Creating Draft PO…' : 'Create Approved Draft PO'}
            </Button>
          </div>
          <DataTable
            columns={purchaseCols}
            data={purchaseData?.suggestions ?? []}
            rowKey={(r) => r.medicineId}
            loading={purchaseLoading}
            emptyTitle="Stock levels healthy"
            emptyMessage="No medicines currently fall below calculated safety stock or reorder points."
          />
        </div>
      )}

      {tab === 'expiry' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 text-sm text-slate-800">
            <span className="font-semibold">Total Estimated At-Risk Value: ₹{(expiryData?.totalAtRiskValue ?? 0).toFixed(2)}</span>
            {expiryData?.narration ? <p className="mt-1 text-slate-600">{expiryData.narration}</p> : null}
          </div>
          <DataTable
            columns={expiryCols}
            data={expiryData?.items ?? []}
            rowKey={(r) => r.batchId}
            loading={expiryLoading}
            emptyTitle="No near-expiry risk"
            emptyMessage="No batches expiring within 120 days."
          />
        </div>
      )}

      {tab === 'forecast' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <Select value={forecastMedId} onChange={(e) => setForecastMedId(e.target.value)} className="w-72">
              <option value="">All Medicines (Aggregate)</option>
              {(medicines?.docs ?? []).map((m) => (
                <option key={m._id} value={m._id}>{m.name}</option>
              ))}
            </Select>
            <Select value={granularity} onChange={(e) => setGranularity(e.target.value as 'weekly' | 'monthly')} className="w-40">
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </Select>
          </div>
          {forecastLoading ? (
            <div className="text-sm text-slate-500">Computing statistical forecast…</div>
          ) : forecastData ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <KpiCard icon={Activity} label="Weighted Moving Avg" value={`${forecastData.movingAverage} units`} sub="Per period" />
                <KpiCard icon={TrendingUp} label="Trend Slope" value={`${forecastData.trendSlope >= 0 ? '+' : ''}${forecastData.trendSlope}/period`} sub="Demand direction" />
                <KpiCard icon={Sparkles} label="Backtest MAPE" value={forecastData.mapeEstimate !== null ? `${forecastData.mapeEstimate}%` : 'N/A'} sub="Forecast error" />
              </div>
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4 text-sm text-slate-700">
                {forecastData.narration}
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="text-xs font-semibold uppercase text-slate-500 mb-2">Next 4 Forecasted Periods</div>
                <div className="grid grid-cols-4 gap-3">
                  {forecastData.forecast.map((val, idx) => (
                    <div key={idx} className="rounded-lg bg-slate-50 p-3 text-center">
                      <div className="text-xs text-slate-400">+{idx + 1} {granularity === 'weekly' ? 'Wk' : 'Mo'}</div>
                      <div className="text-lg font-bold text-indigo-600">{val}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
