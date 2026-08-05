import type { SampleInvoice } from './sampleData';
import { r, statusTone } from './sampleData';
import { InvoiceQr } from './InvoiceQr';
import { InvoiceBankDetails } from './InvoiceBankDetails';

const GRADIENT = 'linear-gradient(120deg, #6a11cb 0%, #2575fc 100%)';

export default function BoldGradient({ data }: { data: SampleInvoice }) {
  const b = data.business;
  const c = data.customer;
  const tone = statusTone(data.paymentStatus);

  return (
    <div style={{ fontFamily: "'Segoe UI', Arial, sans-serif", color: '#1a1a2e', width: 794, background: '#fff', boxSizing: 'border-box' }}>
      <div style={{ background: GRADIENT, color: '#fff', padding: '34px 36px 60px', position: 'relative' }}>
        <h1 style={{ margin: 0, fontSize: 22 }}>{b.name}</h1>
        <div style={{ fontSize: 11.5, opacity: 0.9, marginTop: 8, lineHeight: 1.6, maxWidth: 360 }}>
          {b.address}<br />{b.phone} · GSTIN {b.gstin}<br />Drug Lic {b.drugLicenseRetail}/{b.drugLicenseWholesale}
        </div>
        <div style={{ position: 'absolute', top: 34, right: 36, textAlign: 'right' }}>
          <div style={{ fontSize: 30, fontWeight: 800 }}>INVOICE</div>
          <div style={{ fontSize: 12, opacity: 0.9, marginTop: 2 }}>{data.invNo}</div>
        </div>
      </div>

      <div style={{ background: '#fff', margin: '-38px 36px 0', borderRadius: 12, boxShadow: '0 8px 24px rgba(30,20,80,.12)', padding: '18px 24px', display: 'flex', justifyContent: 'space-between', fontSize: 12, position: 'relative', zIndex: 2 }}>
        <div><span style={{ display: 'block', color: '#9297a8', fontSize: 10, textTransform: 'uppercase', letterSpacing: 0.05, marginBottom: 3 }}>Date</span>{data.date}, {data.time}</div>
        <div><span style={{ display: 'block', color: '#9297a8', fontSize: 10, textTransform: 'uppercase', letterSpacing: 0.05, marginBottom: 3 }}>Customer</span>{c.name}</div>
        <div><span style={{ display: 'block', color: '#9297a8', fontSize: 10, textTransform: 'uppercase', letterSpacing: 0.05, marginBottom: 3 }}>Payment</span>{data.paymentMode}</div>
        <div>
          <span style={{ display: 'block', color: '#9297a8', fontSize: 10, textTransform: 'uppercase', letterSpacing: 0.05, marginBottom: 3 }}>Status</span>
          <span style={{ display: 'inline-block', background: tone.bg, color: tone.fg, fontWeight: 700, fontSize: 11, padding: '4px 12px', borderRadius: 20 }}>{data.paymentStatus}</span>
        </div>
      </div>

      <div style={{ padding: '40px 36px 20px' }}>
        <div style={{ display: 'flex', gap: 24, marginBottom: 22 }}>
          <div>
            <h4 style={{ margin: '0 0 6px', fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.06, color: '#6a11cb' }}>Bill To</h4>
            <p style={{ margin: '2px 0', fontSize: 12.5 }}><strong>{c.name}</strong></p>
            <p style={{ margin: '2px 0', fontSize: 12.5 }}>{c.phone}</p>
            <p style={{ margin: '2px 0', fontSize: 12.5 }}>Ref: {c.doctorRef}</p>
          </div>
          <div>
            <h4 style={{ margin: '0 0 6px', fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.06, color: '#6a11cb' }}>Served By</h4>
            <p style={{ margin: '2px 0', fontSize: 12.5 }}>Cashier: {data.cashier}</p>
            <p style={{ margin: '2px 0', fontSize: 12.5 }}>Counter: 1</p>
          </div>
        </div>

        <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: '0 6px' }}>
          <thead>
            <tr>
              {['Medicine', 'Batch/Exp', 'Qty', 'Rate', 'Disc', 'GST', 'Amount'].map((h) => (
                <th key={h} style={{ textAlign: h === 'Medicine' || h === 'Batch/Exp' ? 'left' : 'right', fontSize: 10, textTransform: 'uppercase', letterSpacing: 0.05, color: '#9297a8', padding: '0 10px 8px' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.items.map((it, i) => (
              <tr key={i}>
                <td style={{ background: '#f7f8fc', padding: '12px 10px', fontSize: 12.5, borderRadius: '8px 0 0 8px' }}>{it.name}</td>
                <td style={{ background: '#f7f8fc', padding: '12px 10px', fontSize: 12.5 }}>{it.batchNo} / {it.expiry}</td>
                <td style={{ background: '#f7f8fc', padding: '12px 10px', fontSize: 12.5, textAlign: 'right' }}>{it.quantity}</td>
                <td style={{ background: '#f7f8fc', padding: '12px 10px', fontSize: 12.5, textAlign: 'right' }}>{it.discountPercent}%</td>
                <td style={{ background: '#f7f8fc', padding: '12px 10px', fontSize: 12.5, textAlign: 'right' }}>{it.gstPercent}%</td>
                <td style={{ background: '#f7f8fc', padding: '12px 10px', fontSize: 12.5, textAlign: 'right', borderRadius: '0 8px 8px 0', fontWeight: 700, color: '#2575fc' }}>{r(it.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
          <div style={{ width: 280, fontSize: 12.5 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 10px' }}><span>Subtotal</span><span>{r(data.subtotal)}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 10px' }}><span>Discount</span><span>-{r(data.discountAmount)}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 10px' }}>
              <span>{data.isInterState ? 'IGST' : 'CGST + SGST'}</span>
              <span>{r(data.isInterState ? data.igst : data.cgst + data.sgst)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 10px' }}><span>Round Off</span><span>+{r(data.roundOff)}</span></div>
            <div style={{ background: GRADIENT, color: '#fff', borderRadius: 8, marginTop: 8, padding: '12px 14px', fontSize: 17, fontWeight: 800, display: 'flex', justifyContent: 'space-between' }}>
              <span>Grand Total</span><span>{r(data.grandTotal)}</span>
            </div>
            {data.dueAmount > 0 && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 10px' }}><span>Paid</span><span>{r(data.paidAmount)}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 10px', fontWeight: 700, color: '#c0392b' }}><span>Balance Due</span><span>{r(data.dueAmount)}</span></div>
              </>
            )}
          </div>
        </div>
        <div style={{ textAlign: 'right', marginTop: 10, fontSize: 11.5, color: '#9297a8' }}>{data.amountInWords}</div>

        <div style={{ marginTop: 30, padding: '18px 0', borderTop: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', fontSize: 10.5, color: '#9297a8' }}>
          <div style={{ maxWidth: 220 }}>
            {data.terms}
            <div style={{ marginTop: 10 }}><InvoiceBankDetails business={b} labelColor="#6a11cb" valueColor="#9297a8" /></div>
          </div>
          <InvoiceQr upiId={b.upiId} payeeName={b.name} amount={data.grandTotal} invNo={data.invNo} fgColor="#2575fc" labelColor="#9297a8" />
          <div style={{ maxWidth: 140, textAlign: 'right' }}>Thank you for choosing us — get well soon!</div>
        </div>
      </div>
    </div>
  );
}
