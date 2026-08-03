import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Drawer } from '@/shared/ui/Drawer';
import { Badge } from '@/shared/ui/Badge';
import { EmptyState } from '@/shared/ui/EmptyState';
import type { Customer } from '@/shared/types';
import * as customerApi from '../api/customer.api';

const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export const CustomerLedgerDrawer: React.FC<{ customer: Customer; onClose: () => void }> = ({ customer, onClose }) => {
  const { data: ledger, isLoading } = useQuery({
    queryKey: ['customer-ledger', customer._id],
    queryFn: () => customerApi.getCustomerLedger(customer._id),
  });

  return (
    <Drawer
      title={customer.name}
      subtitle={`${customer.customerId ?? ''} · ${customer.phone} · Running ledger`}
      onClose={onClose}
      widthClass="max-w-2xl"
    >
      <div className="grid grid-cols-3 gap-3 mb-5">
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
          <div className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider">Outstanding Due</div>
          <div className={`text-lg font-bold mt-0.5 ${customer.outstandingDue > 0 ? 'text-rose-600' : 'text-slate-800'}`}>
            {currency(customer.outstandingDue)}
          </div>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
          <div className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider">Total Spent</div>
          <div className="text-lg font-bold text-slate-800 mt-0.5">{currency(customer.totalSpent)}</div>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
          <div className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider">Loyalty Points</div>
          <div className="text-lg font-bold text-slate-800 mt-0.5">{customer.loyaltyPoints}</div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                {['Date', 'Type', 'Reference', 'Amount', 'Balance'].map((h) => (
                  <th key={h} className="text-left px-3 py-2.5 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-3 py-8 text-center text-xs text-slate-400">Loading…</td>
                </tr>
              ) : !ledger || ledger.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-3 py-8">
                    <EmptyState title="No transactions yet" message="Invoices and payments for this customer will show up here." />
                  </td>
                </tr>
              ) : (
                ledger.map((entry, i) => (
                  <tr key={`${entry.reference}-${i}`} className="hover:bg-slate-50/60">
                    <td className="px-3 py-2.5 text-slate-600">
                      {new Date(entry.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge tone={entry.type === 'invoice' ? 'amber' : 'emerald'}>{entry.type}</Badge>
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-slate-700">{entry.reference}</td>
                    <td className={`px-3 py-2.5 font-semibold ${entry.type === 'invoice' ? 'text-rose-600' : 'text-emerald-600'}`}>
                      {entry.type === 'invoice' ? '+' : '−'}{currency(entry.amount)}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">{currency(entry.balance)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Drawer>
  );
};

export default CustomerLedgerDrawer;
