import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ClipboardCheck, Plus, Check, RotateCcw, SlidersHorizontal, Lock, FileSpreadsheet, FileType } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { Button } from '@/shared/ui/Button';
import { Badge } from '@/shared/ui/Badge';
import { FormField, Input, Select } from '@/shared/ui/Field';
import { Modal } from '@/shared/ui/Modal';
import { Drawer } from '@/shared/ui/Drawer';
import { ExportMenu, downloadBlob } from '@/shared/ui/ExportMenu';
import { EmptyState } from '@/shared/ui/EmptyState';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import { toast } from '@/shared/stores/toastStore';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import * as auditApi from '../api/stockAudit.api';

const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export const StockAudits: React.FC = () => {
  const activeBranchId = useSessionStore((s) => s.activeBranchId);
  const [newOpen, setNewOpen] = useState(false);
  const [scope, setScope] = useState<'full' | 'partial' | 'category' | 'rack'>('full');
  const [category, setCategory] = useState('');
  const [rackLocation, setRackLocation] = useState('');
  const [blindMode, setBlindMode] = useState(false);
  const [isCycleCount, setIsCycleCount] = useState(false);
  const [busy, setBusy] = useState(false);

  const [activeAuditId, setActiveAuditId] = useState<string | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [scanCode, setScanCode] = useState('');

  const { data: audits = [], isLoading, refetch } = useQuery({
    queryKey: ['stock-audits', activeBranchId],
    queryFn: () => auditApi.listAudits(activeBranchId ?? undefined),
  });

  const { data: activeAudit, refetch: refetchDetail } = useQuery({
    queryKey: ['stock-audit-detail', activeAuditId],
    queryFn: () => auditApi.getAudit(activeAuditId!),
    enabled: !!activeAuditId,
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBranchId) { toast.error('Select a branch first.'); return; }
    setBusy(true);
    try {
      const created = await auditApi.createAudit({
        branchId: activeBranchId,
        scope,
        category: scope === 'category' ? category : undefined,
        rackLocation: scope === 'rack' ? rackLocation : undefined,
        blindMode,
        isCycleCount,
      });
      toast.success(`Audit ${created.auditNumber} created`);
      setNewOpen(false);
      refetch();
      setActiveAuditId(created._id);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not create audit.'));
    } finally {
      setBusy(false);
    }
  };

  const handleSaveCounts = async (submit: boolean) => {
    if (!activeAudit) return;
    setBusy(true);
    try {
      const payload = activeAudit.items.map((item) => ({
        batchId: item.batchId,
        countedQty: counts[item.batchId] ?? item.countedQty ?? item.expectedQty ?? 0,
      }));
      await auditApi.saveCounts(activeAudit._id, payload, submit);
      toast.success(submit ? 'Counts submitted for review' : 'Counts saved');
      refetch();
      refetchDetail();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not save counts.'));
    } finally {
      setBusy(false);
    }
  };

  const handleScan = (val: string) => {
    setScanCode(val);
    if (!activeAudit || !val.trim()) return;
    const match = activeAudit.items.find(
      (i) =>
        i.barcode?.toLowerCase() === val.trim().toLowerCase() ||
        i.batchNo.toLowerCase() === val.trim().toLowerCase(),
    );
    if (match) {
      setCounts((p) => ({ ...p, [match.batchId]: (p[match.batchId] ?? match.countedQty ?? 0) + 1 }));
      toast.success(`Scanned ${match.medicineName} (+1)`);
      setScanCode('');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Physical Stock Audits"
        subtitle="Cycle counting, blind verification, variance analysis, and concurrency-safe adjustments"
        actions={<Button icon={Plus} onClick={() => setNewOpen(true)}>New Audit</Button>}
      />

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-10 text-center text-sm text-slate-400">Loading audits…</div>
        ) : !audits.length ? (
          <div className="p-10"><EmptyState title="No stock audits yet" message="Start a full, category, or rack audit." /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-left text-[10.5px] font-bold uppercase text-slate-500">
                  <th className="px-4 py-3">Audit #</th>
                  <th className="px-4 py-3">Scope</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Variance Value</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {audits.map((a) => (
                  <tr key={a._id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <div className="font-mono text-xs font-bold text-slate-800">{a.auditNumber}</div>
                      <div className="text-[11px] text-slate-400">
                        {a.blindMode ? 'Blind' : 'Standard'}{a.isCycleCount ? ' · Cycle' : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs capitalize text-slate-600">{a.scope}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{a.items.length} batches</td>
                    <td className={`px-4 py-3 font-semibold ${a.totalVarianceValue < 0 ? 'text-rose-600' : a.totalVarianceValue > 0 ? 'text-emerald-600' : 'text-slate-600'}`}>
                      {currency(a.totalVarianceValue)}
                    </td>
                    <td className="px-4 py-3"><Badge tone={a.status === 'closed' || a.status === 'stock_adjusted' ? 'emerald' : a.status === 'rejected' ? 'rose' : 'amber'}>{a.status}</Badge></td>
                    <td className="px-4 py-3 text-right">
                      <Button size="sm" variant="secondary" icon={ClipboardCheck} onClick={() => { setCounts({}); setActiveAuditId(a._id); }}>
                        Open
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {newOpen && (
        <Modal title="Start Stock Audit" onClose={() => setNewOpen(false)}>
          <form onSubmit={handleCreate} className="space-y-3">
            <FormField label="Audit Scope">
              <Select value={scope} onChange={(e) => setScope(e.target.value as any)}>
                <option value="full">Full Branch Stock</option>
                <option value="partial">Partial (Sample)</option>
                <option value="category">Category-wise</option>
                <option value="rack">Rack-wise</option>
              </Select>
            </FormField>
            {scope === 'category' && (
              <FormField label="Category" required>
                <Input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Antibiotic" required />
              </FormField>
            )}
            {scope === 'rack' && (
              <FormField label="Rack Location" required>
                <Input value={rackLocation} onChange={(e) => setRackLocation(e.target.value)} placeholder="A-1" required />
              </FormField>
            )}
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input type="checkbox" checked={blindMode} onChange={(e) => setBlindMode(e.target.checked)} />
              Blind counting (hide expected quantities while counting)
            </label>
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input type="checkbox" checked={isCycleCount} onChange={(e) => setIsCycleCount(e.target.checked)} />
              Mark as scheduled cycle count
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setNewOpen(false)}>Cancel</Button>
              <Button type="submit" loading={busy}>Create Audit</Button>
            </div>
          </form>
        </Modal>
      )}

      {activeAudit && (
        <Drawer
          title={`Audit ${activeAudit.auditNumber}`}
          subtitle={`Scope: ${activeAudit.scope} · Status: ${activeAudit.status}`}
          onClose={() => setActiveAuditId(null)}
          widthClass="max-w-3xl"
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Input
                value={scanCode}
                onChange={(e) => handleScan(e.target.value)}
                placeholder="Scan barcode or batch no to increment count (+1)…"
                className="flex-1 min-w-[200px]"
              />
              <ExportMenu<'excel' | 'pdf'>
                formats={[
                  { format: 'excel', label: 'Excel', icon: FileSpreadsheet },
                  { format: 'pdf', label: 'PDF', icon: FileType },
                ]}
                onExport={async (fmt) => {
                  const blob = await auditApi.exportVarianceReport(activeAudit._id, fmt);
                  downloadBlob(blob, `audit-${activeAudit.auditNumber}.${fmt === 'excel' ? 'xlsx' : fmt}`);
                }}
              />
            </div>

            <div className="border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-left font-bold uppercase text-slate-500">
                    <th className="px-3 py-2.5">Medicine / Batch</th>
                    <th className="px-3 py-2.5">Expected</th>
                    <th className="px-3 py-2.5 w-24">Counted</th>
                    <th className="px-3 py-2.5">Variance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeAudit.items.map((item) => (
                    <tr key={item.batchId}>
                      <td className="px-3 py-2">
                        <div className="font-semibold text-slate-800">{item.medicineName}</div>
                        <div className="text-[11px] text-slate-400">Batch {item.batchNo} {item.rackLocation ? `· Rack ${item.rackLocation}` : ''}</div>
                      </td>
                      <td className="px-3 py-2">{item.expectedQty ?? 'Blind'}</td>
                      <td className="px-3 py-2">
                        <Input
                          type="number"
                          min={0}
                          disabled={!['created', 'counting', 'recount_requested'].includes(activeAudit.status)}
                          value={counts[item.batchId] ?? item.countedQty ?? ''}
                          onChange={(e) => setCounts((p) => ({ ...p, [item.batchId]: Math.max(0, Number(e.target.value)) }))}
                        />
                      </td>
                      <td className={`px-3 py-2 font-semibold ${item.varianceQty < 0 ? 'text-rose-600' : item.varianceQty > 0 ? 'text-emerald-600' : 'text-slate-500'}`}>
                        {item.varianceQty} ({currency(item.varianceValue)})
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              {['created', 'counting', 'recount_requested'].includes(activeAudit.status) && (
                <>
                  <Button variant="secondary" loading={busy} onClick={() => handleSaveCounts(false)}>Save Progress</Button>
                  <Button loading={busy} onClick={() => handleSaveCounts(true)}>Submit Counts</Button>
                </>
              )}
              {['submitted', 'review'].includes(activeAudit.status) && (
                <>
                  <Button variant="secondary" icon={RotateCcw} onClick={() => auditApi.reviewAudit(activeAudit._id, 'recount').then(() => { refetch(); refetchDetail(); })}>
                    Request Recount
                  </Button>
                  <Button icon={Check} onClick={() => auditApi.reviewAudit(activeAudit._id, 'approve').then(() => { refetch(); refetchDetail(); })}>
                    Approve
                  </Button>
                </>
              )}
              {activeAudit.status === 'approved' && (
                <Button icon={SlidersHorizontal} onClick={() => auditApi.applyAdjustments(activeAudit._id).then(() => { toast.success('Stock adjusted'); refetch(); refetchDetail(); })}>
                  Apply Stock Adjustments
                </Button>
              )}
              {activeAudit.status === 'stock_adjusted' && (
                <Button icon={Lock} onClick={() => auditApi.closeAudit(activeAudit._id).then(() => { toast.success('Audit closed'); refetch(); refetchDetail(); })}>
                  Close Audit
                </Button>
              )}
            </div>
          </div>
        </Drawer>
      )}
    </div>
  );
};

export default StockAudits;
