import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { EmptyState } from '@/shared/ui/EmptyState';
import * as supplierApi from '../api/supplier.api';

const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const dateFmt = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

/** What this supplier has actually supplied, and at what price — the reverse
 *  pivot of MedicineSuppliersTab, derived from the same purchase history.
 *  Useful when reviewing/negotiating with a distributor. */
export const SupplierMedicinesTab: React.FC<{ supplierId: string }> = ({ supplierId }) => {
  const { data: rows, isLoading } = useQuery({
    queryKey: ['supplier-medicines', supplierId],
    queryFn: () => supplierApi.getSupplierMedicines(supplierId),
  });

  if (isLoading) {
    return <div className="px-3 py-6 text-center text-xs text-slate-400">Loading…</div>;
  }

  if (!rows || rows.length === 0) {
    return (
      <EmptyState
        title="No purchase history yet"
        message="Once you receive stock from this supplier (via a Purchase Order, Add Batch, or Import from Bill), the medicines they've supplied will show up here with pricing."
      />
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              {['Medicine', 'Last Price', 'Price Range', 'Total Qty Supplied', 'Purchases', 'Last Purchased'].map((h) => (
                <th key={h} className="text-left px-4 py-2.5 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r.medicineId} className="hover:bg-slate-50/60">
                <td className="px-4 py-2.5">
                  <div className="font-semibold text-slate-700">{r.medicineName}</div>
                  {r.unit && <div className="text-[11px] text-slate-400">{r.unit}</div>}
                </td>
                <td className="px-4 py-2.5 font-semibold text-slate-700">{currency(r.lastPrice)}</td>
                <td className="px-4 py-2.5 text-slate-600">
                  {currency(r.lowestPrice)}
                  {r.lowestPrice !== r.highestPrice && <span className="text-slate-400"> – {currency(r.highestPrice)}</span>}
                </td>
                <td className="px-4 py-2.5 text-slate-600">{r.totalQuantity}</td>
                <td className="px-4 py-2.5 text-slate-600">{r.purchaseCount}</td>
                <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">{dateFmt(r.lastPurchaseDate)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default SupplierMedicinesTab;
