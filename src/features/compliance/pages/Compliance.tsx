import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FileText, Truck, ShieldAlert, Search, Download } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { FormField, Input } from '@/shared/ui/Field';
import { SearchInput } from '@/shared/ui/SearchInput';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { downloadBlob } from '@/shared/ui/ExportMenu';
import { EmptyState } from '@/shared/ui/EmptyState';
import { firstOfMonth, today, endOfDayISO } from '@/shared/lib/dates';
import * as complianceApi from '../api/compliance.api';

type Tab = 'gstr' | 'eway' | 'license' | 'archive';
const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export const Compliance: React.FC = () => {
  const [tab, setTab] = useState<Tab>('gstr');
  const [from, setFrom] = useState(firstOfMonth());
  const [to, setTo] = useState(today());
  const [threshold, setThreshold] = useState(50000);
  const [archiveQuery, setArchiveQuery] = useState('');

  const { data: gstr } = useQuery({
    queryKey: ['gstr-summary', from, to],
    queryFn: () => complianceApi.getGstrSummary({ from, to: endOfDayISO(to) }),
    enabled: tab === 'gstr',
  });

  const { data: ewayRows } = useQuery({
    queryKey: ['eway-bill', from, to, threshold],
    queryFn: () => complianceApi.getEwayBillExport({ from, to: endOfDayISO(to), threshold }),
    enabled: tab === 'eway',
  });

  const { data: licenseAlerts } = useQuery({
    queryKey: ['license-expiry'],
    queryFn: () => complianceApi.getLicenseExpiryAlerts(90),
    enabled: tab === 'license',
  });

  const { data: archiveResults, refetch: searchNow } = useQuery({
    queryKey: ['archive-search', archiveQuery],
    queryFn: () => complianceApi.searchArchive(archiveQuery),
    enabled: false,
  });

  // Client-side CSV export for the GSTR summary and E-Way Bill tabs — built
  // straight from the loaded data so an accountant can download the filing
  // dataset without another request.
  const csvCell = (v: string | number) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const toCsv = (rows: (string | number)[][]) => rows.map((r) => r.map(csvCell).join(',')).join('\n');

  const buildTabCsv = (): { filename: string; csv: string } | null => {
    if (tab === 'gstr') {
      return gstr && gstr.summary.length
        ? {
            filename: `gstr-summary-${from}_to_${to}.csv`,
            csv: toCsv([
              ['GST%', 'Taxable Value', 'CGST', 'SGST', 'IGST'],
              ...gstr.summary.map((r) => [`${r.gstPercent}%`, r.taxableValue, r.cgst, r.sgst, r.igst]),
            ]),
          }
        : null;
    }
    if (tab === 'eway') {
      return ewayRows && ewayRows.length
        ? {
            filename: `eway-bill-${from}_to_${to}.csv`,
            csv: toCsv([
              ['Invoice', 'Date', 'Buyer', 'Inter-state', 'Total'],
              ...ewayRows.map((r) => [
                r.invNo,
                new Date(r.date).toLocaleDateString('en-IN'),
                r.buyer,
                r.isInterState ? 'Yes' : 'No',
                r.grandTotal,
              ]),
            ]),
          }
        : null;
    }
    return null;
  };

  const handleExportCsv = () => {
    const result = buildTabCsv();
    if (!result) return;
    downloadBlob(new Blob([result.csv], { type: 'text/csv;charset=utf-8;' }), result.filename);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Compliance"
        subtitle="GST regulatory exports, license tracking, and document archive"
        actions={
          tab === 'gstr' || tab === 'eway' ? (
            <Button variant="secondary" icon={Download} onClick={handleExportCsv} disabled={!buildTabCsv()}>
              Export CSV
            </Button>
          ) : undefined
        }
      />

      <div className="flex items-center gap-1.5 border-b border-slate-200 flex-wrap">
        {([
          ['gstr', 'GSTR Summary', FileText],
          ['eway', 'E-Way Bill Export', Truck],
          ['license', 'License Expiry', ShieldAlert],
          ['archive', 'Document Archive', Search],
        ] as const).map(([key, label, Icon]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold border-b-2 -mb-px transition-colors ${
              tab === key ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {(tab === 'gstr' || tab === 'eway') && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex flex-wrap items-end gap-3">
          <FormField label="From"><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></FormField>
          <FormField label="To"><Input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></FormField>
          {tab === 'eway' && (
            <FormField label="Threshold (₹)"><Input type="number" value={threshold} onChange={(e) => setThreshold(Number(e.target.value))} /></FormField>
          )}
        </div>
      )}

      {tab === 'gstr' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 text-xs text-slate-500">{gstr?.invoiceCount ?? 0} invoices in range</div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  {['GST%', 'Taxable Value', 'CGST', 'SGST', 'IGST'].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {!gstr || gstr.summary.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-10"><EmptyState title="No GST data" message="No taxable sales in this date range." /></td></tr>
                ) : (
                  gstr.summary.map((row) => (
                    <tr key={row.gstPercent} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3 font-semibold text-slate-700">{row.gstPercent}%</td>
                      <td className="px-4 py-3 text-slate-600">{currency(row.taxableValue)}</td>
                      <td className="px-4 py-3 text-slate-600">{currency(row.cgst)}</td>
                      <td className="px-4 py-3 text-slate-600">{currency(row.sgst)}</td>
                      <td className="px-4 py-3 text-slate-600">{currency(row.igst)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'eway' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  {['Invoice', 'Date', 'Buyer', 'Inter-state', 'Total'].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {!ewayRows || ewayRows.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-10"><EmptyState title="No qualifying invoices" message="No invoices exceed the threshold in this range." /></td></tr>
                ) : (
                  ewayRows.map((row) => (
                    <tr key={row.invNo} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3 font-semibold text-slate-700">{row.invNo}</td>
                      <td className="px-4 py-3 text-slate-600">{new Date(row.date).toLocaleDateString('en-IN')}</td>
                      <td className="px-4 py-3 text-slate-600">{row.buyer}</td>
                      <td className="px-4 py-3">{row.isInterState ? <Badge tone="purple">Inter-state</Badge> : <Badge tone="slate">Intra-state</Badge>}</td>
                      <td className="px-4 py-3 text-slate-600">{currency(row.grandTotal)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'license' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  {['Scope', 'Name', 'License Type', 'Expiry'].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {!licenseAlerts || licenseAlerts.length === 0 ? (
                  <tr><td colSpan={4} className="px-4 py-10"><EmptyState title="No licenses expiring soon" message="Nothing is within the 90-day alert window." /></td></tr>
                ) : (
                  licenseAlerts.map((a, i) => (
                    <tr key={i} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3"><Badge tone="slate">{a.scope}</Badge></td>
                      <td className="px-4 py-3 font-semibold text-slate-700">{a.name}</td>
                      <td className="px-4 py-3 text-slate-600">{a.type === 'drugLicense' ? 'Drug License' : a.type === 'gstRegistration' ? 'GST Registration' : 'Shop License'}</td>
                      <td className="px-4 py-3"><Badge tone="amber">{new Date(a.expiry).toLocaleDateString('en-IN')}</Badge></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'archive' && (
        <div className="space-y-4">
          <div className="flex gap-2">
            <SearchInput value={archiveQuery} onChange={setArchiveQuery} placeholder="Search invoice number or batch number…" />
            <Button size="md" onClick={() => searchNow()} disabled={!archiveQuery.trim()}>Search</Button>
          </div>
          {archiveResults && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(['invoices', 'creditNotes', 'purchaseBills'] as const).map((key) => (
                <div key={key} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                    {key === 'invoices' ? 'Invoices' : key === 'creditNotes' ? 'Credit Notes' : 'Purchase Bills'}
                  </h3>
                  {archiveResults[key].length === 0 ? (
                    <p className="text-xs text-slate-400">No matches.</p>
                  ) : (
                    <div className="space-y-1.5">
                      {archiveResults[key].map((entry) => (
                        <div key={entry.id} className="flex justify-between text-xs">
                          <span className="text-slate-600">{entry.reference}</span>
                          <span className="font-semibold text-slate-700">{currency(entry.amount)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Compliance;
