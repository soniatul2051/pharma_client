import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Award } from 'lucide-react';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Badge } from '@/shared/ui/Badge';
import * as medicineApi from '../api/medicine.api';

const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const dateFmt = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

/** Price/supplier comparison for one medicine — every distributor who has
 *  ever sold it, business-wide, derived from real purchase history rather
 *  than a manually-maintained price list. Answers "who do I reorder from,
 *  and who's cheapest" without digging through the stock ledger by hand. */
export const MedicineSuppliersTab: React.FC<{ medicineId: string }> = ({ medicineId }) => {
  const { data: rows, isLoading } = useQuery({
    queryKey: ['medicine-suppliers', medicineId],
    queryFn: () => medicineApi.getMedicineSuppliers(medicineId),
  });

  const cheapestId = rows?.length ? rows.reduce((a, b) => (b.lastPrice < a.lastPrice ? b : a)).supplierId : null;

  if (isLoading) {
    return <div className="px-3 py-6 text-center text-xs text-slate-400">Loading…</div>;
  }

  if (!rows || rows.length === 0) {
    return (
      <EmptyState
        title="No purchase history yet"
        message="Once you receive stock for this medicine from a supplier (via a Purchase Order, Add Batch, or Import from Bill), they'll show up here with their price."
      />
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-200">
            {['Supplier', 'Last Price', 'Best Price', 'Total Qty Supplied', 'Purchases', 'Last Purchased'].map((h) => (
              <th key={h} className="text-left px-2.5 py-2 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((r) => (
            <tr key={r.supplierId}>
              <td className="px-2.5 py-2">
                <div className="font-semibold text-slate-700 flex items-center gap-1.5">
                  {r.supplierName}
                  {r.supplierId === cheapestId && (
                    <Badge tone="emerald" className="inline-flex items-center gap-1">
                      <Award className="h-2.5 w-2.5" /> Cheapest
                    </Badge>
                  )}
                </div>
                {r.supplierCode && <div className="text-[11px] text-slate-400">{r.supplierCode}</div>}
              </td>
              <td className="px-2.5 py-2 font-semibold text-slate-700">{currency(r.lastPrice)}</td>
              <td className="px-2.5 py-2 text-slate-600">
                {currency(r.lowestPrice)}
                {r.lowestPrice !== r.highestPrice && <span className="text-slate-400"> – {currency(r.highestPrice)}</span>}
              </td>
              <td className="px-2.5 py-2 text-slate-600">{r.totalQuantity}</td>
              <td className="px-2.5 py-2 text-slate-600">{r.purchaseCount}</td>
              <td className="px-2.5 py-2 text-slate-500 whitespace-nowrap">{dateFmt(r.lastPurchaseDate)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default MedicineSuppliersTab;
