import type { SampleInvoice } from './sampleData';
import { r } from './sampleData';
import { InvoiceQr } from './InvoiceQr';
import { InvoiceBankDetails } from './InvoiceBankDetails';

const INK = '#0f172a';

export default function WholesaleSlateTable({ data }: { data: SampleInvoice }) {
  const b = data.business;
  const c = data.customer;

  const th: React.CSSProperties = { background: INK, color: '#fff', fontWeight: 600, textTransform: 'uppercase', fontSize: 9.5, letterSpacing: 0.4, padding: '5px 6px', textAlign: 'center' };
  const td: React.CSSProperties = { padding: '5px 6px', textAlign: 'center', borderBottom: '1px solid #e5e7eb', fontSize: 10.5 };

  return (
    <div style={{ fontFamily: "'Segoe UI', Arial, sans-serif", color: INK, width: 1123, background: '#fff', boxSizing: 'border-box', padding: '30px 38px', fontSize: 11, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 14, borderBottom: `3px solid ${INK}` }}>
        <div>
          <div style={{ fontSize: 24, fontWeight: 800, letterSpacing: -0.5 }}>{b.name}</div>
          <div style={{ fontSize: 11, color: '#475569', marginTop: 2 }}>{b.address} &nbsp;·&nbsp; Ph: {b.phone}</div>
        </div>
        <div style={{ textAlign: 'right', fontSize: 10.5, color: '#475569', lineHeight: 1.6 }}>
          <div>GSTIN {b.gstin}</div>
          <div>D.L. {b.drugLicenseWholesale || b.drugLicenseRetail}</div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ fontSize: 18, fontWeight: 700 }}>Wholesale Tax Invoice</div>
          <div style={{ fontSize: 10.5, color: '#475569', marginTop: 2 }}>Buyer: {c.name}{c.gstin ? ` · GSTIN ${c.gstin}` : ''}</div>
        </div>
        <div style={{ display: 'flex', gap: 24, fontSize: 11, color: '#334155' }}>
          <div><span style={{ color: '#94a3b8' }}>Invoice</span> {data.invNo}</div>
          <div><span style={{ color: '#94a3b8' }}>Date</span> {data.date}</div>
          <div><span style={{ color: '#94a3b8' }}>Time</span> {data.time}</div>
        </div>
      </div>

      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            {['#', 'Qty', 'Free', 'Pack', 'Product', 'HSN', 'Batch', 'Exp.', 'MRP', 'N.Rate', 'Rate', 'Dis%', 'GST%', 'Amount'].map((h) => (
              <th key={h} style={{ ...th, textAlign: h === 'Product' ? 'left' : 'center' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.items.map((it, i) => (
            <tr key={i} style={i % 2 === 1 ? { background: '#f4f6f9' } : {}}>
              <td style={td}>{i + 1}</td>
              <td style={td}>{it.quantity}</td>
              <td style={td}>{it.freeQty ?? '—'}</td>
              <td style={td}>{it.packSize ?? '—'}</td>
              <td style={{ ...td, textAlign: 'left' }}>{it.name}</td>
              <td style={td}>{it.hsnCode}</td>
              <td style={td}>{it.batchNo}</td>
              <td style={td}>{it.expiry}</td>
              <td style={td}>{(it.mrp ?? it.rate).toFixed(2)}</td>
              <td style={td}>{(it.tradeRate ?? it.rate).toFixed(2)}</td>
              <td style={td}>{it.rate.toFixed(2)}</td>
              <td style={td}>{it.discountPercent.toFixed(2)}</td>
              <td style={td}>{it.gstPercent.toFixed(2)}</td>
              <td style={{ ...td, fontWeight: 700 }}>{it.amount.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 'auto', gap: 24 }}>
        <div style={{ fontSize: 9.5, color: '#64748b', lineHeight: 1.6, maxWidth: 320 }}>
          {data.terms}
        </div>
        <table style={{ width: 260, fontSize: 11 }}>
          <tbody>
            <tr><td style={{ padding: '4px 8px', textAlign: 'left', color: '#475569' }}>Sub Total</td><td style={{ padding: '4px 8px', textAlign: 'right' }}>{r(data.subtotal)}</td></tr>
            <tr><td style={{ padding: '4px 8px', textAlign: 'left', color: '#475569' }}>Discount</td><td style={{ padding: '4px 8px', textAlign: 'right' }}>-{r(data.discountAmount)}</td></tr>
            <tr><td style={{ padding: '4px 8px', textAlign: 'left', color: '#475569' }}>{data.isInterState ? 'IGST' : 'SGST + CGST'}</td><td style={{ padding: '4px 8px', textAlign: 'right' }}>{r(data.isInterState ? data.igst : data.cgst + data.sgst)}</td></tr>
            <tr style={{ fontWeight: 800, fontSize: 14, borderTop: `2px solid ${INK}` }}><td style={{ padding: '4px 8px', textAlign: 'left' }}>Grand Total</td><td style={{ padding: '4px 8px', textAlign: 'right' }}>{r(data.grandTotal)}</td></tr>
            {data.dueAmount > 0 && (
              <tr style={{ fontWeight: 700, color: '#c0392b' }}><td style={{ padding: '4px 8px', textAlign: 'left' }}>Balance Due</td><td style={{ padding: '4px 8px', textAlign: 'right' }}>{r(data.dueAmount)}</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 12, paddingTop: 14, borderTop: '1px solid #e2e8f0', fontSize: 10.5, color: '#334155' }}>
        <div style={{ maxWidth: 300 }}>
          <InvoiceBankDetails business={b} labelColor="#94a3b8" valueColor="#334155" />
        </div>
        <InvoiceQr upiId={b.upiId} payeeName={b.name} amount={data.grandTotal} invNo={data.invNo} fgColor={INK} />
        <div style={{ textAlign: 'right' }}>For {b.name}<br /><br /><br />Authorised Signatory</div>
      </div>
    </div>
  );
}
