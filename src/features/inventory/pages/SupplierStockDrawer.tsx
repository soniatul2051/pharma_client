import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Boxes, IndianRupee, Wallet } from 'lucide-react';
import { Drawer } from '@/shared/ui/Drawer';
import { Badge } from '@/shared/ui/Badge';
import { EmptyState } from '@/shared/ui/EmptyState';
import * as inventoryApi from '../api/inventory.api';

const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const formatDate = (d: string | null) => (d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');

const StatTile: React.FC<{ icon: React.ComponentType<{ className?: string }>; label: string; value: string }> = ({ icon: Icon, label, value }) => (
  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center gap-2.5">
    <div className="h-8 w-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0 text-indigo-600">
      <Icon className="h-4 w-4" />
    </div>
    <div className="min-w-0">
      <div className="text-sm font-bold text-slate-800 truncate">{value}</div>
      <div className="text-[10.5px] text-slate-400">{label}</div>
    </div>
  </div>
);

/** One supplier's current inventory footprint — every medicine they've ever
 *  supplied, with today's on-hand qty/value (not their historical spend,
 *  which is the Reports → Purchases tab). */
export const SupplierStockDrawer: React.FC<{ supplierId: string; onClose: () => void }> = ({ supplierId, onClose }) => {
  const { data, isLoading } = useQuery({
    queryKey: ['inventory-supplier-detail', supplierId],
    queryFn: () => inventoryApi.getSupplierInventoryDetail(supplierId),
  });

  return (
    <Drawer
      title={data?.supplier.name ?? 'Supplier Stock'}
      subtitle={data ? `${data.supplier.supplierId ?? ''} · ${data.supplier.phone || 'No phone on file'}` : undefined}
      onClose={onClose}
      widthClass="max-w-2xl"
    >
      {isLoading || !data ? (
        <div className="text-sm text-slate-400 text-center py-10">Loading…</div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <StatTile icon={Boxes} label="Medicines Supplied" value={String(data.summary.medicineCount)} />
            <StatTile icon={IndianRupee} label="Current Stock Value" value={currency(data.summary.totalStockValue)} />
            <StatTile icon={Wallet} label="Payable Balance" value={currency(data.supplier.payableBalance)} />
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    {['Medicine', 'Current Stock', 'Stock Value', 'Last Purchase Price', 'Last Purchase'].map((h) => (
                      <th key={h} className="text-left px-3 py-2.5 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.medicines.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-3 py-8">
                        <EmptyState title="No medicines supplied yet" message="This supplier has no recorded purchase entries." />
                      </td>
                    </tr>
                  ) : (
                    data.medicines.map((m) => (
                      <tr key={m.medicineId} className="hover:bg-slate-50/60">
                        <td className="px-3 py-2.5">
                          <div className="font-semibold text-slate-700">{m.name}</div>
                          <div className="text-[10.5px] text-slate-400">{m.genericName || m.category || '—'}</div>
                        </td>
                        <td className="px-3 py-2.5 text-slate-600">
                          {m.currentStockQty} {m.unit}
                          {m.currentStockQty === 0 && <Badge tone="slate" className="ml-1.5">Out of stock</Badge>}
                        </td>
                        <td className="px-3 py-2.5 text-slate-600">{currency(m.currentStockValue)}</td>
                        <td className="px-3 py-2.5 text-slate-600">{m.lastPurchasePrice != null ? currency(m.lastPurchasePrice) : '—'}</td>
                        <td className="px-3 py-2.5 text-slate-400 whitespace-nowrap">{formatDate(m.lastPurchaseDate)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </Drawer>
  );
};

export default SupplierStockDrawer;
