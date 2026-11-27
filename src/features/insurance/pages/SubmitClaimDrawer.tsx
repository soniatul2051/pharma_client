import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { Drawer } from '@/shared/ui/Drawer';
import { Button } from '@/shared/ui/Button';
import { FormField, Input } from '@/shared/ui/Field';
import { Badge } from '@/shared/ui/Badge';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import type { Customer } from '@/shared/types';
import * as customerApi from '@/features/customer/api/customer.api';
import * as invoiceApi from '@/features/invoice/api/invoice.api';
import * as insuranceApi from '../api/insurance.api';

const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export const SubmitClaimDrawer: React.FC<{ onClose: () => void; onSaved: () => void }> = ({ onClose, onSaved }) => {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [customerSearch, setCustomerSearch] = useState('');
  const [policyNo, setPolicyNo] = useState('');
  const [insurerName, setInsurerName] = useState('');
  const [tpaName, setTpaName] = useState('');
  const [coveragePercent, setCoveragePercent] = useState(80);
  const [savingPolicy, setSavingPolicy] = useState(false);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { data: custResults } = useQuery({
    queryKey: ['claim-customer-search', customerSearch],
    queryFn: () => customerApi.listCustomers({ search: customerSearch, limit: 8 }),
    enabled: customerSearch.trim().length >= 2,
  });

  const { data: invoices } = useQuery({
    queryKey: ['claim-customer-invoices', customer?._id],
    queryFn: () => invoiceApi.listInvoices({ customerId: customer!._id, limit: 20 }),
    enabled: !!customer && !!customer.insurancePolicy?.policyNo,
  });

  const hasPolicy = !!customer?.insurancePolicy?.policyNo && customer.insurancePolicy.coveragePercent !== undefined;

  const handleSaveInsurancePolicy = async () => {
    if (!customer) return;
    setSavingPolicy(true);
    try {
      const updated = await customerApi.updateCustomer(customer._id, {
        insurancePolicy: { policyNo, insurerName: insurerName || undefined, tpaName: tpaName || undefined, coveragePercent },
      });
      setCustomer(updated);
      toast.success('Insurance policy saved');
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not save policy.'));
    } finally {
      setSavingPolicy(false);
    }
  };

  const handleSubmitClaim = async () => {
    if (!selectedInvoiceId) { setError('Select an invoice to claim against.'); return; }
    setError('');
    setSubmitting(true);
    try {
      await insuranceApi.submitClaim(selectedInvoiceId);
      toast.success('Claim submitted');
      onSaved();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not submit claim.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Drawer
      title="Submit Insurance Claim"
      onClose={onClose}
      widthClass="max-w-xl"
      footer={
        hasPolicy ? (
          <>
            <Button variant="secondary" size="sm" onClick={onClose} disabled={submitting}>Cancel</Button>
            <Button size="sm" onClick={handleSubmitClaim} loading={submitting} disabled={!selectedInvoiceId}>Submit Claim</Button>
          </>
        ) : undefined
      }
    >
      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}

      <div className="space-y-4">
        <FormField label="Customer" required>
          {customer ? (
            <div className="flex items-center justify-between bg-slate-50 rounded-xl p-3">
              <div>
                <div className="text-sm font-semibold text-slate-800">{customer.name}</div>
                <div className="text-[11px] text-slate-400">{customer.phone}</div>
              </div>
              <button onClick={() => { setCustomer(null); setSelectedInvoiceId(''); }} className="text-slate-400 hover:text-rose-600"><X className="h-4 w-4" /></button>
            </div>
          ) : (
            <div className="relative">
              <Input value={customerSearch} onChange={(e) => setCustomerSearch(e.target.value)} placeholder="Search by name or phone…" />
              {custResults && custResults.docs.length > 0 && (
                <div className="absolute z-10 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg max-h-56 overflow-y-auto">
                  {custResults.docs.map((c) => (
                    <button
                      key={c._id}
                      onClick={() => {
                        setCustomer(c);
                        setCustomerSearch('');
                        setPolicyNo(c.insurancePolicy?.policyNo ?? '');
                        setInsurerName(c.insurancePolicy?.insurerName ?? '');
                        setTpaName(c.insurancePolicy?.tpaName ?? '');
                        setCoveragePercent(c.insurancePolicy?.coveragePercent ?? 80);
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-slate-50 border-b border-slate-100 last:border-0"
                    >
                      <div className="text-sm font-semibold text-slate-800">{c.name}</div>
                      <div className="text-[11px] text-slate-400">{c.phone}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </FormField>

        {customer && !hasPolicy && (
          <div className="bg-amber-50/50 border border-amber-200 rounded-xl p-4 space-y-3">
            <h3 className="text-xs font-bold text-amber-700 uppercase tracking-wider">No insurance policy on file</h3>
            <FormField label="Policy Number" required>
              <Input value={policyNo} onChange={(e) => setPolicyNo(e.target.value)} />
            </FormField>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormField label="Insurer Name">
                <Input value={insurerName} onChange={(e) => setInsurerName(e.target.value)} />
              </FormField>
              <FormField label="TPA Name">
                <Input value={tpaName} onChange={(e) => setTpaName(e.target.value)} />
              </FormField>
            </div>
            <FormField label="Coverage %" hint="Percent of the bill the insurer covers">
              <Input type="number" min={0} max={100} value={coveragePercent} onChange={(e) => setCoveragePercent(Number(e.target.value))} />
            </FormField>
            <Button size="sm" onClick={handleSaveInsurancePolicy} loading={savingPolicy} disabled={!policyNo}>Save Policy</Button>
          </div>
        )}

        {customer && hasPolicy && (
          <FormField label="Invoice to Claim Against" required>
            {!invoices || invoices.docs.length === 0 ? (
              <p className="text-xs text-slate-400">No invoices found for this customer.</p>
            ) : (
              <div className="space-y-1.5">
                {invoices.docs.map((inv) => (
                  <label key={inv._id} className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer">
                    <span className="flex items-center gap-2">
                      <input type="radio" checked={selectedInvoiceId === inv._id} onChange={() => setSelectedInvoiceId(inv._id)} />
                      <span className="text-sm font-semibold text-slate-700">{inv.invNo}</span>
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="text-xs text-slate-500">{currency(inv.grandTotal)}</span>
                      <Badge tone="slate">{inv.status}</Badge>
                    </span>
                  </label>
                ))}
              </div>
            )}
          </FormField>
        )}
      </div>
    </Drawer>
  );
};

export default SubmitClaimDrawer;
