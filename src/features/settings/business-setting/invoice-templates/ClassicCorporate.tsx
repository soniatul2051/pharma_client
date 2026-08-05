import type { SampleInvoice } from './sampleData';
import { r, statusTone } from './sampleData';
import { InvoiceQr } from './InvoiceQr';
import { InvoiceBankDetails } from './InvoiceBankDetails';

const NAVY = '#0b3d66';

export default function ClassicCorporate({ data }: { data: SampleInvoice }) {
  const b = data.business;
  const c = data.customer;
  const tone = statusTone(data.paymentStatus);

  return (
    <div style={{ fontFamily: "'Segoe UI', Arial, sans-serif", color: '#1a1a1a', width: 794, background: '#fff', boxSizing: 'border-box' }}>
      <div style={{ background: NAVY, color: '#fff', padding: '26px 34px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 22, letterSpacing: 0.3 }}>{b.name.toUpperCase()}</h1>
          <div style={{ fontSize: 11.5, marginTop: 6, lineHeight: 1.5, opacity: 0.9, maxWidth: 400 }}>
            {b.address}<br />
            Ph: {b.phone} &nbsp;|&nbsp; GSTIN: {b.gstin}<br />
            Drug Lic No: {b.drugLicenseRetail} (Retail) / {b.drugLicenseWholesale} (Wholesale)
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: 2 }}>INVOICE</div>
          <div style={{ fontSize: 11, opacity: 0.85, marginTop: 4 }}>Tax Invoice (GST)</div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '16px 34px', borderBottom: '1px solid #e3e7ee', fontSize: 12, background: '#f7f9fc' }}>
        {[['Invoice No.', data.invNo], ['Date', data.date], ['Time', data.time], ['Payment Mode', data.paymentMode], ['Cashier', data.cashier]].map(([k, v]) => (
          <div key={k}>
            <span style={{ display: 'block', color: '#8892a0', fontSize: 10, textTransform: 'uppercase', letterSpacing: 0.04, marginBottom: 2 }}>{k}</span>
            {v}
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 24, padding: '20px 34px' }}>
        <div style={{ flex: 1 }}>
          <h3 style={{ margin: '0 0 6px', fontSize: 11, color: NAVY, textTransform: 'uppercase', letterSpacing: 0.06, borderBottom: `2px solid ${NAVY}`, display: 'inline-block', paddingBottom: 2 }}>Bill To</h3>
          <p style={{ margin: '3px 0', fontSize: 12.5, lineHeight: 1.5 }}><strong>{c.name}</strong></p>
          <p style={{ margin: '3px 0', fontSize: 12.5, lineHeight: 1.5 }}>Ph: {c.phone}</p>
          <p style={{ margin: '3px 0', fontSize: 12.5, lineHeight: 1.5 }}>Prescribed by: {c.doctorRef}</p>
        </div>
        <div style={{ flex: 1 }}>
          <h3 style={{ margin: '0 0 6px', fontSize: 11, color: NAVY, textTransform: 'uppercase', letterSpacing: 0.06, borderBottom: `2px solid ${NAVY}`, display: 'inline-block', paddingBottom: 2 }}>Payment Status</h3>
          <p style={{ marginTop: 8 }}>
            <span style={{ display: 'inline-block', background: tone.bg, color: tone.fg, fontWeight: 700, padding: '4px 10px', borderRadius: 4, fontSize: 12 }}>{data.paymentStatus}</span>
          </p>
        </div>
      </div>

      <table style={{ width: 'calc(100% - 68px)', borderCollapse: 'collapse', margin: '6px 34px 0' }}>
        <thead>
          <tr>
            {['#', 'Medicine', 'Batch', 'Exp', 'HSN', 'Qty', 'Rate', 'Disc', 'GST', 'Amount'].map((h) => (
              <th key={h} style={{ background: NAVY, color: '#fff', fontSize: 10.5, textTransform: 'uppercase', letterSpacing: 0.03, padding: '9px 8px', textAlign: ['Qty', 'Rate', 'Disc', 'GST', 'Amount'].includes(h) ? 'right' : 'left' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.items.map((it, i) => (
            <tr key={i} style={i % 2 === 1 ? { background: '#f7f9fc' } : {}}>
              <td style={{ padding: 8, fontSize: 12, borderBottom: '1px solid #edf0f4' }}>{i + 1}</td>
              <td style={{ padding: 8, fontSize: 12, borderBottom: '1px solid #edf0f4' }}>{it.name}</td>
              <td style={{ padding: 8, fontSize: 12, borderBottom: '1px solid #edf0f4' }}>{it.batchNo}</td>
              <td style={{ padding: 8, fontSize: 12, borderBottom: '1px solid #edf0f4' }}>{it.expiry}</td>
              <td style={{ padding: 8, fontSize: 12, borderBottom: '1px solid #edf0f4' }}>{it.hsnCode}</td>
              <td style={{ padding: 8, fontSize: 12, borderBottom: '1px solid #edf0f4', textAlign: 'right' }}>{it.quantity}</td>
              <td style={{ padding: 8, fontSize: 12, borderBottom: '1px solid #edf0f4', textAlign: 'right' }}>{it.rate.toFixed(2)}</td>
              <td style={{ padding: 8, fontSize: 12, borderBottom: '1px solid #edf0f4', textAlign: 'right' }}>{it.discountPercent}%</td>
              <td style={{ padding: 8, fontSize: 12, borderBottom: '1px solid #edf0f4', textAlign: 'right' }}>{it.gstPercent}%</td>
              <td style={{ padding: 8, fontSize: 12, borderBottom: '1px solid #edf0f4', textAlign: 'right' }}>{it.amount.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '16px 34px' }}>
        <div style={{ width: 300, fontSize: 12.5 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}><span>Subtotal</span><span>{r(data.subtotal)}</span></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}><span>Discount</span><span>-{r(data.discountAmount)}</span></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}><span>Taxable Value</span><span>{r(data.subtotal - data.discountAmount)}</span></div>
          {data.isInterState ? (
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}><span>IGST</span><span>{r(data.igst)}</span></div>
          ) : (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}><span>CGST</span><span>{r(data.cgst)}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}><span>SGST</span><span>{r(data.sgst)}</span></div>
            </>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}><span>Round Off</span><span>+{r(data.roundOff)}</span></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: `2px solid ${NAVY}`, marginTop: 6, paddingTop: 8, fontSize: 16, fontWeight: 700, color: NAVY }}>
            <span>Grand Total</span><span>{r(data.grandTotal)}</span>
          </div>
          {data.dueAmount > 0 && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', marginTop: 4 }}><span>Amount Paid</span><span>{r(data.paidAmount)}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontWeight: 700, color: '#c0392b' }}><span>Balance Due</span><span>{r(data.dueAmount)}</span></div>
            </>
          )}
        </div>
      </div>
      <div style={{ padding: '0 34px 10px', fontSize: 12, fontStyle: 'italic', color: '#444' }}>Amount in Words: {data.amountInWords}</div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', padding: '22px 34px 30px', borderTop: '1px dashed #ccc', marginTop: 10, fontSize: 10.5, color: '#666' }}>
        <div style={{ maxWidth: 240 }}>
          <strong>Terms:</strong> {data.terms}
          <div style={{ marginTop: 10 }}><InvoiceBankDetails business={b} labelColor="#8892a0" valueColor="#444" /></div>
        </div>
        <InvoiceQr upiId={b.upiId} payeeName={b.name} amount={data.grandTotal} invNo={data.invNo} />
        <div style={{ textAlign: 'center' }}>
          <div>For {b.name}</div>
          <div style={{ marginTop: 34, borderTop: '1px solid #999', paddingTop: 4, width: 140 }}>Authorized Signatory</div>
        </div>
      </div>
    </div>
  );
}
