import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { Download, Printer, Phone, ShieldCheck, AlertCircle, FileText } from 'lucide-react';
import { Button } from '@/shared/ui/Button';
import { Badge } from '@/shared/ui/Badge';
import { Input } from '@/shared/ui/Field';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8030/api/v1';

interface PublicInvoiceData {
  verificationRequired: boolean;
  pharmacy: {
    name: string;
    logoUrl?: string;
    address?: string;
    phone?: string;
    email?: string;
    gstin?: string;
    drugLicenseNo?: string;
    branchName?: string;
  };
  invoiceNumber?: string;
  invoice?: {
    invNo: string;
    createdAt: string;
    status: string;
    isInterState: boolean;
    customerName: string;
    customerPhoneMasked?: string;
    items: Array<{
      medicineName: string;
      batchNo: string;
      expiryDate?: string;
      hsnCode?: string;
      quantity: number;
      rate: number;
      discountPct: number;
      gstPercent: number;
      lineTotal: number;
    }>;
    subtotal: number;
    discountAmount: number;
    cgstTotal: number;
    sgstTotal: number;
    igstTotal: number;
    roundOff: number;
    grandTotal: number;
    paidAmount: number;
    dueAmount: number;
    paymentModes: Array<{ mode: string; amount: number }>;
  };
  expiresAt?: string;
}

const currency = (n: number) =>
  `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const PublicInvoiceViewer: React.FC = () => {
  const { token = '' } = useParams<{ token: string }>();
  const [data, setData] = useState<PublicInvoiceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [phoneLast4, setPhoneLast4] = useState('');
  const [verifying, setVerifying] = useState(false);

  const loadInvoice = async (last4?: string) => {
    setError('');
    try {
      const res = await axios.get<{ data: PublicInvoiceData }>(
        `${API_BASE}/public/invoices/${encodeURIComponent(token)}`,
        { params: last4 ? { phoneLast4: last4 } : undefined },
      );
      setData(res.data.data);
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        (err?.response?.status === 410
          ? 'This invoice link has expired or been revoked.'
          : 'This invoice link is invalid or no longer available.');
      setError(msg);
    } finally {
      setLoading(false);
      setVerifying(false);
    }
  };

  useEffect(() => {
    // Prevent search engine indexing of public bearer invoice links
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    void loadInvoice();
    return () => {
      document.head.removeChild(meta);
    };
  }, [token]);

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (phoneLast4.trim().length !== 4) return;
    setVerifying(true);
    void loadInvoice(phoneLast4.trim());
  };

  const downloadUrl = `${API_BASE}/public/invoices/${encodeURIComponent(token)}/download${
    phoneLast4.trim().length === 4 ? `?phoneLast4=${encodeURIComponent(phoneLast4.trim())}` : ''
  }`;

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-slate-500">
          <div className="h-8 w-8 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin" />
          <p className="text-sm font-medium">Loading digital invoice…</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center space-y-4">
          <div className="mx-auto h-12 w-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-bold text-slate-900">Invoice Unavailable</h1>
          <p className="text-sm text-slate-500">{error || 'Unable to load this invoice.'}</p>
        </div>
      </div>
    );
  }

  if (data.verificationRequired) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <form
          onSubmit={handleVerify}
          className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4"
        >
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900">{data.pharmacy.name}</h1>
              <p className="text-xs text-slate-500">Invoice {data.invoiceNumber}</p>
            </div>
          </div>
          <p className="text-sm text-slate-600">
            Enter the last 4 digits of your registered mobile number to view this invoice.
          </p>
          <Input
            value={phoneLast4}
            onChange={(e) => setPhoneLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
            placeholder="Last 4 digits (e.g. 3210)"
            inputMode="numeric"
            maxLength={4}
            required
          />
          <Button type="submit" className="w-full" loading={verifying}>
            Verify &amp; View Invoice
          </Button>
        </form>
      </div>
    );
  }

  const inv = data.invoice!;
  const statusTone =
    inv.status === 'paid' ? 'emerald' : inv.status === 'cancelled' ? 'rose' : 'amber';

  return (
    <div className="min-h-screen bg-slate-100 py-6 px-3 sm:px-6 print:bg-white print:p-0">
      <div className="max-w-3xl mx-auto space-y-4">
        {/* Action bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <FileText className="h-4 w-4 text-indigo-600" />
            <span>Digital Tax Invoice</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href={downloadUrl}
              download={`Invoice-${inv.invNo}.pdf`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              Download PDF
            </a>
            <Button variant="secondary" size="sm" icon={Printer} onClick={() => window.print()}>
              Print
            </Button>
            {data.pharmacy.phone && (
              <a
                href={`tel:${data.pharmacy.phone}`}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50"
              >
                <Phone className="h-3.5 w-3.5" />
                Contact Pharmacy
              </a>
            )}
          </div>
        </div>

        {/* Invoice Card */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden print:border-0 print:shadow-none">
          <div className="p-5 sm:p-7 border-b border-slate-100 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1">
              {data.pharmacy.logoUrl && (
                <img
                  src={data.pharmacy.logoUrl}
                  alt={data.pharmacy.name}
                  className="h-10 w-auto object-contain mb-2"
                />
              )}
              <h1 className="text-xl font-bold text-slate-900">{data.pharmacy.name}</h1>
              {data.pharmacy.address && (
                <p className="text-xs text-slate-500 max-w-md">{data.pharmacy.address}</p>
              )}
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500 pt-1">
                {data.pharmacy.gstin && <span>GSTIN: {data.pharmacy.gstin}</span>}
                {data.pharmacy.drugLicenseNo && <span>DL: {data.pharmacy.drugLicenseNo}</span>}
                {data.pharmacy.phone && <span>Ph: {data.pharmacy.phone}</span>}
              </div>
            </div>

            <div className="sm:text-right space-y-1">
              <div className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                Invoice #{inv.invNo}
              </div>
              <div className="text-xs text-slate-500">
                {new Date(inv.createdAt).toLocaleDateString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })}
              </div>
              <div>
                <Badge tone={statusTone}>{inv.status.toUpperCase()}</Badge>
              </div>
            </div>
          </div>

          <div className="px-5 sm:px-7 py-4 bg-slate-50/70 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div>
              <span className="text-slate-400 uppercase font-semibold mr-2">Billed To:</span>
              <span className="font-semibold text-slate-800">{inv.customerName}</span>
              {inv.customerPhoneMasked && (
                <span className="text-slate-500 ml-2">({inv.customerPhoneMasked})</span>
              )}
            </div>
            {inv.paymentModes.length > 0 && (
              <div className="text-slate-600">
                Payment:{' '}
                <span className="font-semibold">
                  {inv.paymentModes.map((p) => `${p.mode.toUpperCase()} (${currency(p.amount)})`).join(', ')}
                </span>
              </div>
            )}
          </div>

          {/* Items table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <th className="py-3 px-5 font-semibold">Item</th>
                  <th className="py-3 px-3 font-semibold">Batch</th>
                  <th className="py-3 px-3 font-semibold text-right">Qty</th>
                  <th className="py-3 px-3 font-semibold text-right">Rate</th>
                  <th className="py-3 px-3 font-semibold text-right">GST</th>
                  <th className="py-3 px-5 font-semibold text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {inv.items.map((item, idx) => (
                  <tr key={idx} className="border-b border-slate-100 last:border-0">
                    <td className="py-3 px-5">
                      <div className="font-semibold text-slate-800">{item.medicineName}</div>
                      {item.hsnCode && (
                        <div className="text-[11px] text-slate-400">HSN {item.hsnCode}</div>
                      )}
                    </td>
                    <td className="py-3 px-3 text-slate-600">
                      <div>{item.batchNo}</div>
                      {item.expiryDate && (
                        <div className="text-[11px] text-slate-400">
                          Exp {new Date(item.expiryDate).toLocaleDateString('en-IN', { month: '2-digit', year: '2-digit' })}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right text-slate-700">{item.quantity}</td>
                    <td className="py-3 px-3 text-right text-slate-700">{currency(item.rate)}</td>
                    <td className="py-3 px-3 text-right text-slate-500">{item.gstPercent}%</td>
                    <td className="py-3 px-5 text-right font-semibold text-slate-900">
                      {currency(item.lineTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="p-5 sm:p-7 bg-slate-50/50 border-t border-slate-100 flex flex-col sm:items-end">
            <div className="w-full sm:w-72 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{currency(inv.subtotal)}</span>
              </div>
              {inv.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Discount</span>
                  <span>−{currency(inv.discountAmount)}</span>
                </div>
              )}
              {inv.isInterState ? (
                <div className="flex justify-between text-slate-600">
                  <span>IGST</span>
                  <span>{currency(inv.igstTotal)}</span>
                </div>
              ) : (
                <>
                  <div className="flex justify-between text-slate-600">
                    <span>CGST</span>
                    <span>{currency(inv.cgstTotal)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>SGST</span>
                    <span>{currency(inv.sgstTotal)}</span>
                  </div>
                </>
              )}
              <div className="flex justify-between text-sm font-bold text-slate-900 pt-2 border-t border-slate-200">
                <span>Grand Total</span>
                <span>{currency(inv.grandTotal)}</span>
              </div>
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>Paid Amount</span>
                <span>{currency(inv.paidAmount)}</span>
              </div>
              {inv.dueAmount > 0 && (
                <div className="flex justify-between text-rose-600 font-bold">
                  <span>Balance Due</span>
                  <span>{currency(inv.dueAmount)}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
