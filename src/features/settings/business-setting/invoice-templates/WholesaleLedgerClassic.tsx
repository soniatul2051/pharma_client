import type { SampleInvoice } from './sampleData';
import { r } from './sampleData';
import { InvoiceQr } from './InvoiceQr';
import { InvoiceBankDetails } from './InvoiceBankDetails';

const INK = '#3d2b1a';
const LINE = '#7a5230';
const HEAD_BG = '#f2e6d3';

export default function WholesaleLedgerClassic({ data }: { data: SampleInvoice }) {
  const b = data.business;
  const c = data.customer;

  const th: React.CSSProperties = { border: `1px solid ${LINE}`, padding: '4px 6px', textAlign: 'center', background: HEAD_BG, fontWeight: 700, fontFamily: "Georgia,'Times New Roman',serif" };
  const td: React.CSSProperties = { border: `1px solid ${LINE}`, padding: '4px 6px', textAlign: 'center', fontSize: 10.5 };

  return (
    <div style={{ fontFamily: "Georgia,'Times New Roman',serif", color: INK, width: 1123, background: '#fff', boxSizing: 'border-box', padding: '26px 36px', fontSize: 11, display: 'flex', flexDirection: 'column', gap: 8, border: `6px double ${LINE}` }}>
      <div style={{ textAlign: 'center', paddingBottom: 8, borderBottom: `2px solid ${LINE}` }}>
        <div style={{ fontSize: 24, fontWeight: 700, letterSpacing: 1 }}>{b.name}</div>
        <div style={{ fontSize: 11, marginTop: 2 }}>{b.address} &nbsp;|&nbsp; Ph. {b.phone}</div>
        <div style={{ fontSize: 10.5, marginTop: 2 }}>GSTIN: {b.gstin} &nbsp;|&nbsp; D.L. No.: {b.drugLicenseWholesale || b.drugLicenseRetail}</div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5 }}>
        <div><em>Invoice No.</em> {data.invNo} &nbsp;&nbsp; <em>Date</em> {data.date} &nbsp;&nbsp; <em>Time</em> {data.time}</div>
        <div style={{ fontWeight: 700 }}>Buyer: {c.name}{c.gstin ? ` (GSTIN ${c.gstin})` : ''}</div>
      </div>

      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 10.5 }}>
        <thead>
          <tr>
            {['Sn.', 'Qty', 'Free', 'Pack', 'Product', 'HSN', 'Batch', 'Exp.', 'MRP', 'N.Rate', 'Rate', 'Dis', 'SGST', 'CGST', 'Amount'].map((h) => (
              <th key={h} style={th}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.items.map((it, i) => (
            <tr key={i}>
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
              <td style={td}>{(it.sgstAmount ?? 0).toFixed(2)}</td>
              <td style={td}>{(it.cgstAmount ?? 0).toFixed(2)}</td>
              <td style={{ ...td, fontWeight: 700 }}>{it.amount.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ display: 'flex', gap: 14, marginTop: 'auto', alignItems: 'flex-start' }}>
        <div style={{ flex: 1, fontSize: 10, lineHeight: 1.6 }}>
          <strong>Terms:</strong> {data.terms}
        </div>
        <table style={{ width: 230, fontSize: 11 }}>
          <tbody>
            <tr><td style={{ border: `1px solid ${LINE}`, padding: '4px 8px', textAlign: 'left', background: HEAD_BG, fontWeight: 700 }}>Sub Total</td><td style={{ border: `1px solid ${LINE}`, padding: '4px 8px', textAlign: 'right' }}>{r(data.subtotal)}</td></tr>
            <tr><td style={{ border: `1px solid ${LINE}`, padding: '4px 8px', textAlign: 'left', background: HEAD_BG, fontWeight: 700 }}>{data.isInterState ? 'IGST' : 'SGST/CGST'}</td><td style={{ border: `1px solid ${LINE}`, padding: '4px 8px', textAlign: 'right' }}>{r(data.isInterState ? data.igst : data.cgst + data.sgst)}</td></tr>
            <tr style={{ fontSize: 13 }}><td style={{ border: `1px solid ${LINE}`, padding: '4px 8px', textAlign: 'left', background: HEAD_BG, fontWeight: 700 }}>Grand Total</td><td style={{ border: `1px solid ${LINE}`, padding: '4px 8px', textAlign: 'right' }}>{r(data.grandTotal)}</td></tr>
          </tbody>
        </table>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 12, paddingTop: 10, borderTop: `1px solid ${LINE}` }}>
        <div style={{ maxWidth: 300 }}>
          <InvoiceBankDetails business={b} labelColor="#7a5230" valueColor={INK} />
        </div>
        <InvoiceQr upiId={b.upiId} payeeName={b.name} amount={data.grandTotal} invNo={data.invNo} fgColor={INK} size={66} />
        <div style={{ textAlign: 'right', fontSize: 11, lineHeight: 1.5 }}>For {b.name}<br /><br /><br />Authorised Signatory</div>
      </div>
    </div>
  );
}
