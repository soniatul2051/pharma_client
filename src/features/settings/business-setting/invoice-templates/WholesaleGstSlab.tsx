import type { SampleInvoice } from './sampleData';
import { r } from './sampleData';
import { InvoiceQr } from './InvoiceQr';
import { InvoiceBankDetails } from './InvoiceBankDetails';

const INK = '#1a1a1a';
const BORDER = '#333';
const HEAD_BG = '#eef0f2';

const GST_SLABS = [5, 12, 18, 28];

export default function WholesaleGstSlab({ data }: { data: SampleInvoice }) {
  const b = data.business;
  const c = data.customer;

  // Group line items into the standard GST-rate slabs so the summary table
  // matches how distributors reconcile SGST/CGST for filing — same shape as
  // the paper "Credit GST Invoice" formats pharmacies already use.
  const slabs = GST_SLABS.map((rate) => {
    const rows = data.items.filter((it) => it.gstPercent === rate);
    const total = rows.reduce((s, it) => s + (it.taxableValue ?? it.amount), 0);
    const cgst = rows.reduce((s, it) => s + (it.cgstAmount ?? 0), 0);
    const sgst = rows.reduce((s, it) => s + (it.sgstAmount ?? 0), 0);
    return { rate, total, cgst, sgst };
  });
  const slabTotals = slabs.reduce(
    (acc, s) => ({ total: acc.total + s.total, cgst: acc.cgst + s.cgst, sgst: acc.sgst + s.sgst }),
    { total: 0, cgst: 0, sgst: 0 },
  );

  const th: React.CSSProperties = { border: `1px solid ${BORDER}`, padding: '3px 5px', textAlign: 'center', background: HEAD_BG, fontWeight: 700 };
  const td: React.CSSProperties = { border: `1px solid ${BORDER}`, padding: '3px 5px', textAlign: 'center' };

  return (
    <div style={{ fontFamily: "'Segoe UI', Arial, sans-serif", color: INK, width: 1123, background: '#fff', boxSizing: 'border-box', padding: '24px 34px', fontSize: 11, display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: `2px solid ${INK}`, paddingBottom: 8 }}>
        <div>
          <div style={{ fontSize: 12, fontWeight: 700, marginTop: 2 }}>M/s {b.name}</div>
          <div style={{ fontSize: 11, lineHeight: 1.5, marginTop: 2 }}>
            {b.address}<br />
            Ph.No.: {b.phone}
          </div>
        </div>
        <div style={{ textAlign: 'right', fontSize: 11, lineHeight: 1.6 }}>
          <div>GSTIN: {b.gstin}</div>
          <div>D.L.No.: {b.drugLicenseWholesale || b.drugLicenseRetail}</div>
        </div>
      </div>

      <div style={{ textAlign: 'center', fontWeight: 800, fontSize: 15, letterSpacing: 1, border: `1px solid ${INK}`, padding: 4, background: HEAD_BG }}>
        CREDIT GST INVOICE
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 24px', fontSize: 11, border: `1px solid ${BORDER}`, padding: '8px 10px' }}>
        <div><strong>Invoice No.:</strong> {data.invNo}</div>
        <div><strong>Time:</strong> {data.time}</div>
        <div><strong>Date:</strong> {data.date}</div>
        <div><strong>Buyer:</strong> {c.name}{c.gstin ? ` · GSTIN ${c.gstin}` : ''}</div>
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

      <div style={{ display: 'flex', gap: 16, marginTop: 4 }}>
        <table style={{ width: '60%', borderCollapse: 'collapse', fontSize: 11 }}>
          <thead>
            <tr>
              {['Class', 'Taxable', 'SGST', 'CGST', 'Total GST'].map((h) => (
                <th key={h} style={{ border: `1px solid ${BORDER}`, padding: '3px 6px', textAlign: h === 'Class' ? 'left' : 'right', background: HEAD_BG }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {slabs.map((s) => (
              <tr key={s.rate}>
                <td style={{ border: `1px solid ${BORDER}`, padding: '3px 6px' }}>GST {s.rate.toFixed(2)}</td>
                <td style={{ border: `1px solid ${BORDER}`, padding: '3px 6px', textAlign: 'right' }}>{s.total.toFixed(2)}</td>
                <td style={{ border: `1px solid ${BORDER}`, padding: '3px 6px', textAlign: 'right' }}>{s.sgst.toFixed(2)}</td>
                <td style={{ border: `1px solid ${BORDER}`, padding: '3px 6px', textAlign: 'right' }}>{s.cgst.toFixed(2)}</td>
                <td style={{ border: `1px solid ${BORDER}`, padding: '3px 6px', textAlign: 'right' }}>{(s.sgst + s.cgst).toFixed(2)}</td>
              </tr>
            ))}
            <tr style={{ fontWeight: 700 }}>
              <td style={{ border: `1px solid ${BORDER}`, padding: '3px 6px' }}>TOTAL</td>
              <td style={{ border: `1px solid ${BORDER}`, padding: '3px 6px', textAlign: 'right' }}>{slabTotals.total.toFixed(2)}</td>
              <td style={{ border: `1px solid ${BORDER}`, padding: '3px 6px', textAlign: 'right' }}>{slabTotals.sgst.toFixed(2)}</td>
              <td style={{ border: `1px solid ${BORDER}`, padding: '3px 6px', textAlign: 'right' }}>{slabTotals.cgst.toFixed(2)}</td>
              <td style={{ border: `1px solid ${BORDER}`, padding: '3px 6px', textAlign: 'right' }}>{(slabTotals.sgst + slabTotals.cgst).toFixed(2)}</td>
            </tr>
          </tbody>
        </table>
        <table style={{ width: '40%', borderCollapse: 'collapse', fontSize: 11 }}>
          <tbody>
            <tr><td style={{ border: `1px solid ${BORDER}`, padding: '3px 8px' }}>SUB TOTAL</td><td style={{ border: `1px solid ${BORDER}`, padding: '3px 8px', textAlign: 'right' }}>{r(data.subtotal)}</td></tr>
            <tr><td style={{ border: `1px solid ${BORDER}`, padding: '3px 8px' }}>DISCOUNT</td><td style={{ border: `1px solid ${BORDER}`, padding: '3px 8px', textAlign: 'right' }}>-{r(data.discountAmount)}</td></tr>
            {data.isInterState ? (
              <tr><td style={{ border: `1px solid ${BORDER}`, padding: '3px 8px' }}>IGST PAYABLE</td><td style={{ border: `1px solid ${BORDER}`, padding: '3px 8px', textAlign: 'right' }}>{r(data.igst)}</td></tr>
            ) : (
              <>
                <tr><td style={{ border: `1px solid ${BORDER}`, padding: '3px 8px' }}>SGST PAYABLE</td><td style={{ border: `1px solid ${BORDER}`, padding: '3px 8px', textAlign: 'right' }}>{r(data.sgst)}</td></tr>
                <tr><td style={{ border: `1px solid ${BORDER}`, padding: '3px 8px' }}>CGST PAYABLE</td><td style={{ border: `1px solid ${BORDER}`, padding: '3px 8px', textAlign: 'right' }}>{r(data.cgst)}</td></tr>
              </>
            )}
            <tr><td style={{ border: `1px solid ${BORDER}`, padding: '3px 8px' }}>ROUND OFF</td><td style={{ border: `1px solid ${BORDER}`, padding: '3px 8px', textAlign: 'right' }}>{r(data.roundOff)}</td></tr>
            <tr style={{ fontWeight: 700 }}><td style={{ border: `1px solid ${BORDER}`, padding: '3px 8px' }}>GRAND TOTAL</td><td style={{ border: `1px solid ${BORDER}`, padding: '3px 8px', textAlign: 'right' }}>{r(data.grandTotal)}</td></tr>
          </tbody>
        </table>
      </div>

      <div style={{ fontSize: 11, fontStyle: 'italic', marginTop: 2 }}>
        {data.amountInWords}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, marginTop: 'auto', borderTop: `1px solid ${BORDER}`, paddingTop: 6 }}>
        <div style={{ lineHeight: 1.5, maxWidth: 260 }}>
          <strong>Terms &amp; Conditions</strong><br />
          {data.terms}
        </div>
        <InvoiceBankDetails business={b} />
        <InvoiceQr upiId={b.upiId} payeeName={b.name} amount={data.grandTotal} invNo={data.invNo} />
        <div style={{ textAlign: 'right', lineHeight: 1.5 }}>
          For {b.name}<br /><br /><br />
          Authorised Signatory
        </div>
      </div>
    </div>
  );
}
