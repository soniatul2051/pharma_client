import type { SampleInvoice } from './sampleData';
import { r } from './sampleData';
import { InvoiceQr } from './InvoiceQr';
import { InvoiceBankDetails } from './InvoiceBankDetails';

const GREEN = '#0f7a5c';

export default function PharmaMedicalGreen({ data }: { data: SampleInvoice }) {
  const b = data.business;
  const c = data.customer;

  return (
    <div style={{ fontFamily: "'Segoe UI', Arial, sans-serif", color: '#1c2b22', width: 794, background: '#fff', borderRadius: 14, overflow: 'hidden', boxSizing: 'border-box' }}>
      <div style={{ background: GREEN, color: '#fff', padding: '24px 32px', display: 'flex', alignItems: 'center', gap: 16 }}>
        <div style={{ width: 46, height: 46, background: '#fff', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
            <path d="M4.93 19.07a6 6 0 0 1 0-8.49l4.24-4.24a6 6 0 1 1 8.49 8.49l-2.83 2.83" stroke={GREEN} strokeWidth={2} strokeLinecap="round" />
            <path d="M8.46 15.54l7.07-7.07" stroke={GREEN} strokeWidth={2} strokeLinecap="round" />
          </svg>
        </div>
        <div>
          <h1 style={{ margin: 0, fontSize: 19 }}>{b.name}</h1>
          <div style={{ fontSize: 11, opacity: 0.9, marginTop: 4 }}>{b.tagline}</div>
        </div>
        <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
          <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: 1 }}>TAX INVOICE</div>
          <div style={{ fontSize: 11, opacity: 0.9 }}>{data.invNo}</div>
        </div>
      </div>

      <div style={{ background: '#d9f0e6', padding: '10px 32px', display: 'flex', gap: 28, fontSize: 11.5, color: '#0f5c44', flexWrap: 'wrap' }}>
        <div><b style={{ color: '#0a3d2d' }}>Address:</b> {b.address}</div>
        <div><b style={{ color: '#0a3d2d' }}>Phone:</b> {b.phone}</div>
        <div><b style={{ color: '#0a3d2d' }}>GSTIN:</b> {b.gstin}</div>
        <div><b style={{ color: '#0a3d2d' }}>Drug Lic:</b> {b.drugLicenseRetail}/{b.drugLicenseWholesale}</div>
      </div>

      <div style={{ padding: '24px 32px' }}>
        <div style={{ display: 'flex', gap: 20, marginBottom: 18 }}>
          <div style={{ flex: 1, background: '#f5faf7', border: '1px solid #d9ede3', borderRadius: 10, padding: '14px 16px' }}>
            <h4 style={{ margin: '0 0 8px', fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.05, color: GREEN }}>Patient / Customer</h4>
            <p style={{ margin: '3px 0', fontSize: 12.5 }}><strong>{c.name}</strong> &nbsp;·&nbsp; {c.phone}</p>
            <p style={{ margin: '3px 0', fontSize: 12.5 }}>Prescribed by: {c.doctorRef}</p>
          </div>
          <div style={{ flex: 1, background: '#f5faf7', border: '1px solid #d9ede3', borderRadius: 10, padding: '14px 16px' }}>
            <h4 style={{ margin: '0 0 8px', fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.05, color: GREEN }}>Invoice Details</h4>
            <p style={{ margin: '3px 0', fontSize: 12.5 }}>Date: {data.date} &nbsp;·&nbsp; Time: {data.time}</p>
            <p style={{ margin: '3px 0', fontSize: 12.5 }}>Payment: {data.paymentMode} &nbsp;·&nbsp; Cashier: {data.cashier}</p>
          </div>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 6, borderRadius: 10, overflow: 'hidden' }}>
          <thead>
            <tr>
              {['Medicine', 'Batch / Exp', 'Qty', 'Rate', 'Disc', 'GST', 'Amount'].map((h) => (
                <th key={h} style={{ background: GREEN, color: '#fff', padding: '9px 8px', fontSize: 10.5, textTransform: 'uppercase', textAlign: h === 'Medicine' || h === 'Batch / Exp' ? 'left' : 'right' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.items.map((it, i) => (
              <tr key={i} style={i % 2 === 1 ? { background: '#f5faf7' } : {}}>
                <td style={{ padding: 8, fontSize: 12, borderBottom: '1px solid #e7f2ec' }}>
                  {it.name}
                  {it.isRx && <span style={{ display: 'inline-block', background: '#fff3e0', color: '#b45f06', fontSize: 9.5, fontWeight: 700, padding: '1px 6px', borderRadius: 4, marginLeft: 6 }}>RX</span>}
                </td>
                <td style={{ padding: 8, fontSize: 12, borderBottom: '1px solid #e7f2ec' }}>{it.batchNo} / {it.expiry}</td>
                <td style={{ padding: 8, fontSize: 12, borderBottom: '1px solid #e7f2ec', textAlign: 'right' }}>{it.quantity}</td>
                <td style={{ padding: 8, fontSize: 12, borderBottom: '1px solid #e7f2ec', textAlign: 'right' }}>{it.rate.toFixed(2)}</td>
                <td style={{ padding: 8, fontSize: 12, borderBottom: '1px solid #e7f2ec', textAlign: 'right' }}>{it.discountPercent}%</td>
                <td style={{ padding: 8, fontSize: 12, borderBottom: '1px solid #e7f2ec', textAlign: 'right' }}>{it.gstPercent}%</td>
                <td style={{ padding: 8, fontSize: 12, borderBottom: '1px solid #e7f2ec', textAlign: 'right' }}>{it.amount.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
          <div style={{ width: 290, background: '#f5faf7', borderRadius: 10, padding: '14px 18px', fontSize: 12.5 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}><span>Subtotal</span><span>{r(data.subtotal)}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}><span>Discount</span><span>-{r(data.discountAmount)}</span></div>
            {data.isInterState ? (
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}><span>IGST</span><span>{r(data.igst)}</span></div>
            ) : (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}><span>CGST</span><span>{r(data.cgst)}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}><span>SGST</span><span>{r(data.sgst)}</span></div>
              </>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}><span>Round Off</span><span>+{r(data.roundOff)}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: `2px solid ${GREEN}`, marginTop: 6, paddingTop: 8, fontSize: 17, fontWeight: 700, color: GREEN }}>
              <span>Grand Total</span><span>{r(data.grandTotal)}</span>
            </div>
            {data.dueAmount > 0 && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}><span>Paid</span><span>{r(data.paidAmount)}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontWeight: 700, color: '#c0392b' }}><span>Balance Due</span><span>{r(data.dueAmount)}</span></div>
              </>
            )}
          </div>
        </div>
        <div style={{ marginTop: 10, fontSize: 12, color: '#567', fontStyle: 'italic' }}>Amount in words: {data.amountInWords}</div>

        <div style={{ marginTop: 24, paddingTop: 16, borderTop: '1px dashed #cde5da', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', fontSize: 10.5, color: '#6b8579' }}>
          <div style={{ maxWidth: 240 }}>
            <b>RX</b> = Prescription item, sold against valid prescription. {data.terms}
            <div style={{ marginTop: 10 }}><InvoiceBankDetails business={b} labelColor="#0f7a5c" valueColor="#6b8579" /></div>
          </div>
          <InvoiceQr upiId={b.upiId} payeeName={b.name} amount={data.grandTotal} invNo={data.invNo} fgColor={GREEN} labelColor="#6b8579" />
          <div style={{ textAlign: 'center' }}>
            <div>For {b.name}</div>
            <div style={{ marginTop: 30, borderTop: '1px solid #9ab', paddingTop: 4, width: 140 }}>Authorized Signatory</div>
          </div>
        </div>
      </div>
    </div>
  );
}
