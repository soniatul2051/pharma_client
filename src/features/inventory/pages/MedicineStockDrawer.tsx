import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Package, IndianRupee, Layers, CalendarClock } from 'lucide-react';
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

/** Read-only drill-down for one medicine's current stock, opened from the
 *  Inventory overview. Batch creation/adjustment stays on the Medicines page
 *  (BatchesDrawer) — this view exists to trace stock back to its supplier. */
export const MedicineStockDrawer: React.FC<{ medicineId: string; branchId?: string; onClose: () => void }> = ({
  medicineId,
  branchId,
  onClose,
}) => {
  const { data, isLoading } = useQuery({
    queryKey: ['inventory-medicine-detail', medicineId, branchId],
    queryFn: () => inventoryApi.getMedicineInventoryDetail(medicineId, branchId),
  });

  return (
    <Drawer
      title={data?.medicine.name ?? 'Medicine Stock'}
      subtitle={data ? `${data.medicine.medicineId ?? ''} · ${data.medicine.genericName || 'No generic name'}` : undefined}
      onClose={onClose}
      widthClass="max-w-2xl"
    >
      {isLoading || !data ? (
        <div className="text-sm text-slate-400 text-center py-10">Loading…</div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <StatTile icon={Package} label="Total Stock" value={`${data.summary.totalQuantity} ${data.medicine.unit}`} />
            <StatTile icon={IndianRupee} label="Stock Value" value={currency(data.summary.stockValue)} />
            <StatTile icon={Layers} label="Batches" value={String(data.summary.batchCount)} />
            <StatTile icon={CalendarClock} label="Nearest Expiry" value={formatDate(data.summary.nearestExpiry)} />
          </div>

          {data.summary.isLowStock && (
            <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-amber-700 text-xs font-semibold">
              Stock is at or below the low-stock threshold ({data.medicine.lowStockThreshold} {data.medicine.unit}).
            </div>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    {['Batch No', 'Branch', 'Expiry', 'Qty', 'MRP', 'Supplier', ''].map((h) => (
                      <th key={h} className="text-left px-3 py-2.5 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.batches.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-3 py-8">
                        <EmptyState title="No batches" message="This medicine has no batches recorded yet." />
                      </td>
                    </tr>
                  ) : (
                    data.batches.map((b) => (
                      <tr key={b.batchId} className="hover:bg-slate-50/60">
                        <td className="px-3 py-2.5 font-semibold text-slate-700">{b.batchNo}</td>
                        <td className="px-3 py-2.5 text-slate-500">{b.branch?.name ?? '—'}</td>
                        <td className="px-3 py-2.5 text-slate-600">{formatDate(b.expiryDate)}</td>
                        <td className="px-3 py-2.5 text-slate-600">
                          {b.quantity}
                          {b.quantity === 0 && <Badge tone="slate" className="ml-1.5">Out of stock</Badge>}
                        </td>
                        <td className="px-3 py-2.5 text-slate-600">{currency(b.sellingPrice)}</td>
                        <td className="px-3 py-2.5">
                          {b.supplier ? (
                            <div>
                              <div className="font-semibold text-slate-700">{b.supplier.name}</div>
                              <div className="text-[10.5px] text-slate-400">{b.supplier.supplierId ?? ''}</div>
                            </div>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-slate-400 whitespace-nowrap">{formatDate(b.lastPurchaseDate)}</td>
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

export default MedicineStockDrawer;
