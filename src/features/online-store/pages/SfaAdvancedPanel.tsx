import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Map, FileText, Package, Target, Wallet, Presentation, Check, X } from 'lucide-react';
import { Button } from '@/shared/ui/Button';
import { Badge } from '@/shared/ui/Badge';
import { FormField, Input, Select } from '@/shared/ui/Field';
import { toast } from '@/shared/stores/toastStore';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import * as sfaApi from '../api/sfaAdvanced.api';

type SubTab = 'dcrs' | 'territories' | 'samples' | 'visual-aids' | 'targets' | 'expenses';

export const SfaAdvancedPanel: React.FC = () => {
  const [sub, setSub] = useState<SubTab>('dcrs');
  const [contactName, setContactName] = useState('');
  const [callType, setCallType] = useState<'doctor' | 'chemist' | 'stockist'>('doctor');
  const [products, setProducts] = useState('');
  const [terrName, setTerrName] = useState('');
  const [terrCode, setTerrCode] = useState('');
  const [expCat, setExpCat] = useState<'travel' | 'daily_allowance' | 'fuel' | 'hotel_food' | 'other'>('travel');
  const [expAmt, setExpAmt] = useState(0);

  const { data: dcrs = [], refetch: refetchDcrs } = useQuery({
    queryKey: ['sfa-dcrs'],
    queryFn: sfaApi.listDcrs,
    enabled: sub === 'dcrs',
  });
  const { data: territories = [], refetch: refetchTerr } = useQuery({
    queryKey: ['sfa-territories'],
    queryFn: sfaApi.listTerritories,
    enabled: sub === 'territories',
  });
  const { data: samples = [] } = useQuery({
    queryKey: ['sfa-samples'],
    queryFn: sfaApi.listSamples,
    enabled: sub === 'samples',
  });
  const { data: visualAids = [] } = useQuery({
    queryKey: ['sfa-visual-aids'],
    queryFn: sfaApi.listVisualAids,
    enabled: sub === 'visual-aids',
  });
  const { data: targets = [] } = useQuery({
    queryKey: ['sfa-targets'],
    queryFn: sfaApi.listTargets,
    enabled: sub === 'targets',
  });
  const { data: expenses = [], refetch: refetchExp } = useQuery({
    queryKey: ['sfa-expenses'],
    queryFn: sfaApi.listFieldExpenses,
    enabled: sub === 'expenses',
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {([
          ['dcrs', 'Daily Call Reports', FileText],
          ['territories', 'Territories', Map],
          ['samples', 'Samples', Package],
          ['visual-aids', 'Visual Aids', Presentation],
          ['targets', 'Targets & POB', Target],
          ['expenses', 'Field Expenses', Wallet],
        ] as const).map(([key, label, Icon]) => (
          <button
            key={key}
            onClick={() => setSub(key)}
            className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border ${
              sub === key
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {sub === 'dcrs' && (
        <div className="space-y-3">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await sfaApi.createDcr({
                  callType,
                  contactName,
                  productsDiscussed: products.split(',').map((s) => s.trim()).filter(Boolean),
                  status: 'submitted',
                });
                toast.success('DCR submitted');
                setContactName('');
                setProducts('');
                refetchDcrs();
              } catch (err) {
                toast.error(apiErrorMessage(err, 'Failed to submit DCR.'));
              }
            }}
            className="bg-white rounded-xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
          >
            <FormField label="Call Type">
              <Select value={callType} onChange={(e) => setCallType(e.target.value as any)}>
                <option value="doctor">Doctor</option>
                <option value="chemist">Chemist</option>
                <option value="stockist">Stockist</option>
              </Select>
            </FormField>
            <FormField label="Contact Name" required>
              <Input value={contactName} onChange={(e) => setContactName(e.target.value)} required />
            </FormField>
            <FormField label="Products Discussed">
              <Input value={products} onChange={(e) => setProducts(e.target.value)} placeholder="Dolo 650, Atorva" />
            </FormField>
            <Button type="submit">Submit DCR</Button>
          </form>

          <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
            {dcrs.map((d: any) => (
              <div key={d._id} className="p-3 flex items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-semibold text-slate-800">{d.contactName} ({d.callType})</div>
                  <div className="text-slate-400">{(d.productsDiscussed ?? []).join(', ') || 'No products listed'}</div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={d.status === 'approved' ? 'emerald' : d.status === 'rejected' ? 'rose' : 'amber'}>{d.status}</Badge>
                  {d.status === 'submitted' && (
                    <>
                      <Button size="sm" variant="secondary" icon={Check} onClick={() => sfaApi.reviewDcr(d._id, 'approved').then(() => refetchDcrs())}>Approve</Button>
                      <Button size="sm" variant="ghost" icon={X} onClick={() => sfaApi.reviewDcr(d._id, 'rejected').then(() => refetchDcrs())}>Reject</Button>
                    </>
                  )}
                </div>
              </div>
            ))}
            {!dcrs.length && <div className="p-6 text-center text-xs text-slate-400">No DCRs logged yet.</div>}
          </div>
        </div>
      )}

      {sub === 'territories' && (
        <div className="space-y-3">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await sfaApi.createTerritory({ name: terrName, code: terrCode, level: 'territory' });
                toast.success('Territory created');
                setTerrName('');
                setTerrCode('');
                refetchTerr();
              } catch (err) {
                toast.error(apiErrorMessage(err, 'Could not create territory.'));
              }
            }}
            className="bg-white rounded-xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
          >
            <FormField label="Territory Name" required><Input value={terrName} onChange={(e) => setTerrName(e.target.value)} required /></FormField>
            <FormField label="Code" required><Input value={terrCode} onChange={(e) => setTerrCode(e.target.value)} placeholder="MUM-WEST" required /></FormField>
            <Button type="submit">Add Territory</Button>
          </form>
          <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
            {territories.map((t: any) => (
              <div key={t._id} className="p-3 flex justify-between text-xs">
                <span className="font-semibold text-slate-800">{t.name} ({t.code})</span>
                <span className="text-slate-400 capitalize">{t.level}</span>
              </div>
            ))}
            {!territories.length && <div className="p-6 text-center text-xs text-slate-400">No territories configured.</div>}
          </div>
        </div>
      )}

      {sub === 'samples' && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 text-xs text-slate-500">
          {samples.length ? `${samples.length} sample allocations tracked.` : 'No sample allocations yet.'}
        </div>
      )}
      {sub === 'visual-aids' && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 text-xs text-slate-500">
          {visualAids.length ? `${visualAids.length} digital visual aids available.` : 'No visual aids uploaded yet.'}
        </div>
      )}
      {sub === 'targets' && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 text-xs text-slate-500">
          {targets.length ? `${targets.length} sales/POB targets configured.` : 'No targets configured yet.'}
        </div>
      )}

      {sub === 'expenses' && (
        <div className="space-y-3">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await sfaApi.submitFieldExpense({ category: expCat, amount: expAmt });
                toast.success('Field expense submitted');
                setExpAmt(0);
                refetchExp();
              } catch (err) {
                toast.error(apiErrorMessage(err, 'Could not submit expense.'));
              }
            }}
            className="bg-white rounded-xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
          >
            <FormField label="Category">
              <Select value={expCat} onChange={(e) => setExpCat(e.target.value as any)}>
                <option value="travel">Travel Allowance</option>
                <option value="daily_allowance">Daily Allowance</option>
                <option value="fuel">Fuel</option>
                <option value="hotel_food">Hotel & Food</option>
                <option value="other">Other</option>
              </Select>
            </FormField>
            <FormField label="Amount (₹)" required>
              <Input type="number" min={1} value={expAmt} onChange={(e) => setExpAmt(Number(e.target.value))} required />
            </FormField>
            <Button type="submit">Submit Claim</Button>
          </form>
          <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
            {expenses.map((ex: any) => (
              <div key={ex._id} className="p-3 flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-800 capitalize">{ex.category.replace('_', ' ')} — ₹{ex.amount}</span>
                <div className="flex items-center gap-2">
                  <Badge tone={ex.status === 'approved' || ex.status === 'reimbursed' ? 'emerald' : 'amber'}>{ex.status}</Badge>
                  {ex.status === 'pending' && (
                    <Button size="sm" variant="secondary" onClick={() => sfaApi.reviewFieldExpense(ex._id, 'approved').then(() => refetchExp())}>Approve</Button>
                  )}
                </div>
              </div>
            ))}
            {!expenses.length && <div className="p-6 text-center text-xs text-slate-400">No field expenses submitted.</div>}
          </div>
        </div>
      )}
    </div>
  );
};

export default SfaAdvancedPanel;
