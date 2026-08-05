import type { SampleInvoice } from './sampleData';
import { r, statusTone } from './sampleData';
import { InvoiceQr } from './InvoiceQr';
import { InvoiceBankDetails } from './InvoiceBankDetails';

const TEAL = '#14b8a6';

export default function MinimalistModern({ data }: { data: SampleInvoice }) {
  const b = data.business;
  const c = data.customer;
  const tone = statusTone(data.paymentStatus);

  return (
    <div style={{ fontFamily: "'Helvetica Neue', Arial, sans-serif", color: '#222', width: 794, background: '#fff', padding: '46px 48px', boxSizing: 'border-box' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 40 }}>
        <div>
          <h1 style={{ fontSize: 19, fontWeight: 600, margin: 0, letterSpacing: 0.2 }}>{b.name}</h1>
          <div style={{ fontSize: 11.5, color: '#888', marginTop: 8, lineHeight: 1.6 }}>
            {b.address}<br />
            {b.phone} &nbsp;·&nbsp; GSTIN {b.gstin}<br />
            Drug Lic. {b.drugLicenseRetail} / {b.drugLicenseWholesale}
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 34, fontWeight: 200, letterSpacing: 4, color: TEAL }}>Invoice</div>
          <div style={{ fontSize: 12, color: '#888', marginTop: 4 }}>{data.invNo} &nbsp;·&nbsp; {data.date}</div>
        </div>
      </div>
      <hr style={{ border: 'none', borderTop: '1px solid #eee', margin: '0 0 30px' }} />

      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 30, fontSize: 12.5 }}>
        <div style={{ lineHeight: 1.7 }}>
          <div style={{ color: '#aaa', fontSize: 10, textTransform: 'uppercase', letterSpacing: 0.08, marginBottom: 4 }}>Billed To</div>
          <div><strong>{c.name}</strong></div>
          <div>{c.phone}</div>
          <div>Ref: {c.doctorRef}</div>
        </div>
        <div style={{ textAlign: 'right', lineHeight: 1.7 }}>
          <div style={{ color: '#aaa', fontSize: 10, textTransform: 'uppercase', letterSpacing: 0.08, marginBottom: 4 }}>Status</div>
          <span style={{ display: 'inline-block', fontSize: 10, letterSpacing: 0.05, textTransform: 'uppercase', fontWeight: 600, color: tone.fg, border: `1px solid ${tone.fg}`, padding: '4px 10px', borderRadius: 20 }}>
            {data.paymentStatus} · {data.paymentMode}
          </span>
          <div style={{ marginTop: 10, color: '#aaa' }}>Cashier: {data.cashier} &nbsp;·&nbsp; {data.time}</div>
        </div>
      </div>

      <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 6 }}>
        <thead>
          <tr>
            {['Item', 'Qty', 'Rate', 'Disc', 'GST', 'Amount'].map((h) => (
              <th key={h} style={{ textAlign: h === 'Item' ? 'left' : 'right', fontSize: 10, textTransform: 'uppercase', letterSpacing: 0.06, color: '#aaa', fontWeight: 500, padding: '0 6px 10px', borderBottom: '1px solid #222' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.items.map((it, i) => (
            <tr key={i}>
              <td style={{ padding: '11px 6px', fontSize: 12.5, borderBottom: '1px solid #f0f0f0' }}>
                <div style={{ fontWeight: 500 }}>{it.name}</div>
                <div style={{ fontSize: 10.5, color: '#999', marginTop: 2 }}>Batch {it.batchNo} · Exp {it.expiry} · HSN {it.hsnCode}</div>
              </td>
              <td style={{ padding: '11px 6px', fontSize: 12.5, borderBottom: '1px solid #f0f0f0', textAlign: 'right' }}>{it.quantity}</td>
              <td style={{ padding: '11px 6px', fontSize: 12.5, borderBottom: '1px solid #f0f0f0', textAlign: 'right' }}>{it.rate.toFixed(2)}</td>
              <td style={{ padding: '11px 6px', fontSize: 12.5, borderBottom: '1px solid #f0f0f0', textAlign: 'right' }}>{it.discountPercent}%</td>
              <td style={{ padding: '11px 6px', fontSize: 12.5, borderBottom: '1px solid #f0f0f0', textAlign: 'right' }}>{it.gstPercent}%</td>
              <td style={{ padding: '11px 6px', fontSize: 12.5, borderBottom: '1px solid #f0f0f0', textAlign: 'right' }}>{it.amount.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 18 }}>
        <div style={{ width: 260, fontSize: 12.5 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', color: '#555' }}><span>Subtotal</span><span>{r(data.subtotal)}</span></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', color: '#555' }}><span>Discount</span><span>−{r(data.discountAmount)}</span></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', color: '#555' }}>
            <span>{data.isInterState ? 'IGST' : 'CGST + SGST'}</span>
            <span>{r(data.isInterState ? data.igst : data.cgst + data.sgst)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', color: '#555' }}><span>Round off</span><span>+{r(data.roundOff)}</span></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '2px solid #111', marginTop: 8, paddingTop: 10, fontSize: 18, fontWeight: 600, color: '#111' }}>
            <span>Total</span><span>{r(data.grandTotal)}</span>
          </div>
          {data.dueAmount > 0 && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', color: '#555' }}><span>Paid</span><span>{r(data.paidAmount)}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', fontWeight: 700, color: '#c0392b' }}><span>Balance Due</span><span>{r(data.dueAmount)}</span></div>
            </>
          )}
        </div>
      </div>
      <div style={{ marginTop: 14, fontSize: 11.5, color: '#999', textAlign: 'right' }}>{data.amountInWords}</div>

      <div style={{ marginTop: 50, paddingTop: 20, borderTop: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', fontSize: 10.5, color: '#999' }}>
        <div style={{ maxWidth: 220 }}>
          {data.terms}
          <div style={{ marginTop: 10 }}><InvoiceBankDetails business={b} labelColor="#bbb" valueColor="#777" /></div>
        </div>
        <InvoiceQr upiId={b.upiId} payeeName={b.name} amount={data.grandTotal} invNo={data.invNo} fgColor="#111" labelColor="#aaa" />
        <div style={{ textAlign: 'right', maxWidth: 140 }}>Computer-generated invoice — no signature required</div>
      </div>
    </div>
  );
}
