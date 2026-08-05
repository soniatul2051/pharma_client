import type { SampleInvoice } from './sampleData';
import { r } from './sampleData';
import { InvoiceQr } from './InvoiceQr';
import { InvoiceBankDetails } from './InvoiceBankDetails';

const INK = '#20303f';
const ACCENT = '#0e5f8a';
const LINE = '#cdd9e2';

export default function A4LandscapeWholesale({ data }: { data: SampleInvoice }) {
  const b = data.business;
  const c = data.customer;
  const taxable = data.subtotal - data.discountAmount;

  return (
    <div style={{ fontFamily: "'Segoe UI', Arial, sans-serif", color: INK, width: 1123, background: '#fff', boxSizing: 'border-box', padding: '22px 30px', fontSize: 11 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: `2px solid ${ACCENT}`, paddingBottom: 12 }}>
        <div>
          <div style={{ fontSize: 19, fontWeight: 800, color: ACCENT }}>{b.name}</div>
          <div style={{ fontSize: 10.5, color: '#556', marginTop: 3 }}>{b.address} · {b.phone} · GSTIN {b.gstin}</div>
          <div style={{ fontSize: 10.5, color: '#556' }}>Wholesale Drug Licence: {b.drugLicenseWholesale}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 16, fontWeight: 800, letterSpacing: 1.5, color: ACCENT }}>WHOLESALE INVOICE</div>
          <div style={{ fontSize: 11, marginTop: 3 }}>{data.invNo} · {data.date}</div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 24, marginTop: 12 }}>
        <div style={{ flex: 1, border: `1px solid ${LINE}`, borderRadius: 6, padding: '9px 12px' }}>
          <div style={{ fontSize: 9.5, textTransform: 'uppercase', letterSpacing: 0.06, color: '#7c8b98' }}>Buyer (Retailer)</div>
          <div style={{ fontWeight: 700, marginTop: 2 }}>{c.name}</div>
          <div style={{ color: '#556' }}>{c.address}</div>
          <div style={{ color: '#556' }}>Ph: {c.phone} · GSTIN {c.gstin}</div>
        </div>
        <div style={{ flex: 1, border: `1px solid ${LINE}`, borderRadius: 6, padding: '9px 12px' }}>
          <div style={{ fontSize: 9.5, textTransform: 'uppercase', letterSpacing: 0.06, color: '#7c8b98' }}>Dispatch Details</div>
          <div>Payment: {data.paymentMode} · Status: {data.paymentStatus}</div>
          <div>Handled by: {data.cashier}</div>
        </div>
      </div>

      <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 12 }}>
        <thead>
          <tr>
            {['#', 'Item', 'Batch', 'Exp', 'HSN', 'Qty', 'MRP', 'Trade Rate', 'Scheme%', 'GST%', 'Amount'].map((h) => (
              <th key={h} style={{ background: ACCENT, color: '#fff', fontSize: 10, textTransform: 'uppercase', padding: '7px 8px', textAlign: ['Item'].includes(h) ? 'left' : h === '#' || h === 'Batch' || h === 'Exp' || h === 'HSN' ? 'center' : 'right' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.items.map((it, i) => (
            <tr key={i} style={i % 2 === 1 ? { background: '#f4f8fb' } : {}}>
              <td style={{ padding: '6px 8px', fontSize: 10.5, borderBottom: `1px solid ${LINE}`, textAlign: 'center' }}>{i + 1}</td>
              <td style={{ padding: '6px 8px', fontSize: 10.5, borderBottom: `1px solid ${LINE}` }}>{it.name}</td>
              <td style={{ padding: '6px 8px', fontSize: 10.5, borderBottom: `1px solid ${LINE}`, textAlign: 'center' }}>{it.batchNo}</td>
              <td style={{ padding: '6px 8px', fontSize: 10.5, borderBottom: `1px solid ${LINE}`, textAlign: 'center' }}>{it.expiry}</td>
              <td style={{ padding: '6px 8px', fontSize: 10.5, borderBottom: `1px solid ${LINE}`, textAlign: 'center' }}>{it.hsnCode}</td>
              <td style={{ padding: '6px 8px', fontSize: 10.5, borderBottom: `1px solid ${LINE}`, textAlign: 'right' }}>{it.quantity}</td>
              <td style={{ padding: '6px 8px', fontSize: 10.5, borderBottom: `1px solid ${LINE}`, textAlign: 'right' }}>{(it.mrp ?? it.rate).toFixed(2)}</td>
              <td style={{ padding: '6px 8px', fontSize: 10.5, borderBottom: `1px solid ${LINE}`, textAlign: 'right' }}>{(it.tradeRate ?? it.rate).toFixed(2)}</td>
              <td style={{ padding: '6px 8px', fontSize: 10.5, borderBottom: `1px solid ${LINE}`, textAlign: 'right' }}>{it.schemePercent ?? 0}%</td>
              <td style={{ padding: '6px 8px', fontSize: 10.5, borderBottom: `1px solid ${LINE}`, textAlign: 'right' }}>{it.gstPercent}%</td>
              <td style={{ padding: '6px 8px', fontSize: 10.5, borderBottom: `1px solid ${LINE}`, textAlign: 'right', fontWeight: 700 }}>{it.amount.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 14 }}>
        <div style={{ maxWidth: 480, fontSize: 10, color: '#7c8b98', lineHeight: 1.5 }}>
          <strong style={{ color: INK }}>Terms:</strong> {data.terms}
        </div>
        <div style={{ width: 300, fontSize: 11.5 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0' }}><span>Gross Value</span><span>{r(data.subtotal)}</span></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0' }}><span>Discount + Scheme</span><span>-{r(data.discountAmount)}</span></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0' }}><span>Taxable Value</span><span>{r(taxable)}</span></div>
          {data.isInterState ? (
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0' }}><span>IGST</span><span>{r(data.igst)}</span></div>
          ) : (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0' }}><span>CGST</span><span>{r(data.cgst)}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0' }}><span>SGST</span><span>{r(data.sgst)}</span></div>
            </>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0' }}><span>Round Off</span><span>+{r(data.roundOff)}</span></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: `2px solid ${ACCENT}`, marginTop: 6, paddingTop: 8, fontSize: 15, fontWeight: 800, color: ACCENT }}>
            <span>Net Payable</span><span>{r(data.grandTotal)}</span>
          </div>
          {data.dueAmount > 0 && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0' }}><span>Paid</span><span>{r(data.paidAmount)}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', fontWeight: 800, color: '#c0392b' }}><span>Balance Due</span><span>{r(data.dueAmount)}</span></div>
            </>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 24, paddingTop: 14, borderTop: `1px solid ${LINE}`, fontSize: 10.5 }}>
        <div style={{ maxWidth: 400 }}>
          Amount in words: {data.amountInWords}
          <div style={{ marginTop: 10 }}><InvoiceBankDetails business={b} labelColor={ACCENT} valueColor="#556" /></div>
        </div>
        <InvoiceQr upiId={b.upiId} payeeName={b.name} amount={data.grandTotal} invNo={data.invNo} fgColor={ACCENT} labelColor="#7c8b98" />
        <div style={{ textAlign: 'center' }}>
          <div>For {b.name}</div>
          <div style={{ marginTop: 28, borderTop: `1px solid ${INK}`, paddingTop: 4, width: 160 }}>Authorized Signatory</div>
        </div>
      </div>
    </div>
  );
}
