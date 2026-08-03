import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Star, Pencil, Trash2, Percent, Calculator } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { Button } from '@/shared/ui/Button';
import { Badge } from '@/shared/ui/Badge';
import { SearchInput } from '@/shared/ui/SearchInput';
import { Select, Input } from '@/shared/ui/Field';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { TaxClass, type TaxRate } from '@/shared/types';
import * as taxApi from '../../api/tax.api';
import { TaxRateFormDrawer } from './TaxRateFormDrawer';

const CLASS_OPTIONS: (TaxClass | 'ALL')[] = ['ALL', ...Object.values(TaxClass)];

function TaxCard({ tax, onEdit, onDelete, onToggleDefault, deleting }: {
  tax: TaxRate; onEdit: () => void; onDelete: () => void; onToggleDefault: () => void; deleting: boolean;
}) {
  return (
    <div className={`bg-white rounded-2xl border shadow-sm p-4 space-y-3 ${!tax.isActive ? 'opacity-60' : ''} ${tax.isDefault ? 'border-amber-300' : 'border-slate-200'}`}>
      <div className="flex items-start gap-3">
        <div className="h-11 w-11 shrink-0 rounded-full bg-indigo-50 text-indigo-600 flex flex-col items-center justify-center">
          <span className="text-sm font-extrabold leading-none">{tax.rate}%</span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-sm font-bold text-slate-900">{tax.name}</span>
            {tax.isDefault && <Star className="h-3 w-3 text-amber-400 fill-amber-400" />}
          </div>
          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
            <span className="font-mono text-[10px] text-slate-400">{tax.code}</span>
            <Badge tone="indigo">{tax.taxClass}</Badge>
            <Badge tone={tax.taxType === 'INCLUSIVE' ? 'sky' : 'slate'}>{tax.taxType}</Badge>
            <Badge tone={tax.isActive ? 'emerald' : 'rose'}>{tax.isActive ? 'Active' : 'Inactive'}</Badge>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button onClick={onToggleDefault} title="Set as default" className={`h-7 w-7 rounded-lg flex items-center justify-center ${tax.isDefault ? 'bg-amber-100 text-amber-500' : 'bg-slate-50 text-slate-400'}`}>
            <Star className="h-3.5 w-3.5" fill={tax.isDefault ? 'currentColor' : 'none'} />
          </button>
          <button onClick={onEdit} className="h-7 w-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button onClick={onDelete} disabled={deleting} className="h-7 w-7 rounded-lg bg-red-50 text-red-500 flex items-center justify-center disabled:opacity-50">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {tax.components.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {tax.components.map((c, i) => (
            <span key={i} className="text-[10.5px] font-semibold px-1.5 py-0.5 rounded bg-slate-50 border border-slate-200 text-slate-600">
              {c.name} <span className="opacity-60">{c.rate}%</span>
            </span>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[10px] text-slate-400">
        <div className="flex gap-1.5 flex-wrap">
          {tax.appliesTo.map((a) => <span key={a} className="font-semibold text-indigo-600">{a.replace(/_/g, ' ')}</span>)}
        </div>
        <div className="flex gap-2">
          {tax.hsnCode && <span className="font-mono">HSN {tax.hsnCode}</span>}
          {tax.sacCode && <span className="font-mono">SAC {tax.sacCode}</span>}
        </div>
      </div>
    </div>
  );
}

function TaxCalculator({ taxes }: { taxes: TaxRate[] }) {
  const [amount, setAmount] = useState('');
  const [taxRateId, setTaxRateId] = useState('');
  const [result, setResult] = useState<taxApi.TaxCalculationResult | null>(null);
  const [loading, setLoading] = useState(false);

  const calculate = async () => {
    if (!amount || !taxRateId) return;
    setLoading(true);
    try {
      setResult(await taxApi.calculateTax({ amount: parseFloat(amount), taxRateId }));
    } catch {
      toast.error('Calculation failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3">
      <div className="flex items-center gap-2">
        <Calculator className="h-4 w-4 text-indigo-500" />
        <p className="text-sm font-bold text-slate-800">Tax Calculator</p>
      </div>
      <div className="flex flex-col sm:flex-row gap-2 sm:items-end">
        <div className="flex-1">
          <label className="block text-[10.5px] font-bold text-slate-500 uppercase tracking-wider mb-1">Amount</label>
          <Input type="number" min={0} value={amount} onChange={(e) => { setAmount(e.target.value); setResult(null); }} placeholder="Enter amount" />
        </div>
        <div className="flex-1">
          <label className="block text-[10.5px] font-bold text-slate-500 uppercase tracking-wider mb-1">Tax Rate</label>
          <Select value={taxRateId} onChange={(e) => { setTaxRateId(e.target.value); setResult(null); }}>
            <option value="">Select rate…</option>
            {taxes.map((t) => <option key={t._id} value={t._id}>{t.name} ({t.rate}%)</option>)}
          </Select>
        </div>
        <Button size="sm" onClick={calculate} loading={loading} disabled={!amount || !taxRateId}>Calculate</Button>
      </div>
      {result && (
        <div className="bg-slate-50 rounded-xl px-4 py-3 flex flex-wrap gap-4 text-xs">
          <div><span className="block text-slate-400">Base</span><span className="font-bold text-slate-800">₹{result.baseAmount.toFixed(2)}</span></div>
          <div><span className="block text-slate-400">Tax</span><span className="font-bold text-indigo-600">₹{result.taxAmount.toFixed(2)}</span></div>
          <div><span className="block text-slate-400">Total</span><span className="font-bold text-slate-900">₹{result.totalAmount.toFixed(2)}</span></div>
        </div>
      )}
    </div>
  );
}

export const TaxSettings: React.FC = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState<TaxClass | 'ALL'>('ALL');
  const [drawer, setDrawer] = useState<{ mode: 'create' } | { mode: 'edit'; tax: TaxRate } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TaxRate | null>(null);
  const [deleting, setDeleting] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['tax-rates', search, classFilter],
    queryFn: () => taxApi.listTaxRates({ search: search || undefined, taxClass: classFilter }),
  });

  const taxes = data?.docs ?? [];
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['tax-rates'] });

  const toggleDefaultMutation = useMutation({
    mutationFn: (tax: TaxRate) => taxApi.updateTaxRate(tax._id, { isDefault: !tax.isDefault }),
    onSuccess: () => { invalidate(); toast.success('Updated.'); },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await taxApi.deleteTaxRate(deleteTarget._id);
      toast.success('Tax rate deactivated.');
      invalidate();
      setDeleteTarget(null);
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Tax Settings"
        subtitle="Manage a reusable GST/IGST/VAT rate catalog for reference and quick calculation"
        actions={<Button icon={Plus} onClick={() => setDrawer({ mode: 'create' })}>Add Tax Rate</Button>}
      />

      <TaxCalculator taxes={taxes.filter((t) => t.isActive)} />

      <div className="flex flex-col sm:flex-row gap-2.5">
        <SearchInput value={search} onChange={setSearch} placeholder="Search name or code…" />
        <Select value={classFilter} onChange={(e) => setClassFilter(e.target.value as TaxClass | 'ALL')} className="sm:w-40">
          {CLASS_OPTIONS.map((c) => <option key={c} value={c}>{c === 'ALL' ? 'All Classes' : c}</option>)}
        </Select>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-36 rounded-2xl bg-slate-100 animate-pulse" />)}
        </div>
      ) : taxes.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm">
          <EmptyState icon={Percent} title="No tax rates found" message="Add your first tax rate to start building a reference catalog." />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {taxes.map((tax) => (
            <TaxCard
              key={tax._id}
              tax={tax}
              onEdit={() => setDrawer({ mode: 'edit', tax })}
              onDelete={() => setDeleteTarget(tax)}
              onToggleDefault={() => toggleDefaultMutation.mutate(tax)}
              deleting={deleteTarget?._id === tax._id && deleting}
            />
          ))}
        </div>
      )}

      {drawer && (
        <TaxRateFormDrawer
          initial={drawer.mode === 'edit' ? drawer.tax : undefined}
          onClose={() => setDrawer(null)}
          onSaved={() => { setDrawer(null); invalidate(); }}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Deactivate Tax Rate?"
          message={`"${deleteTarget.name}" will be deactivated and hidden from selection, but kept in history.`}
          confirmLabel="Deactivate"
          loading={deleting}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
};

export default TaxSettings;
