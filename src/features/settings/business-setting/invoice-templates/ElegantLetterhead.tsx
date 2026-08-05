import type { SampleInvoice } from './sampleData';
import { r } from './sampleData';
import { InvoiceQr } from './InvoiceQr';
import { InvoiceBankDetails } from './InvoiceBankDetails';

const GOLD = '#8a6d3b';

export default function ElegantLetterhead({ data }: { data: SampleInvoice }) {
  const b = data.business;
  const c = data.customer;

  return (
    <div style={{ fontFamily: "Georgia, 'Times New Roman', serif", color: '#2b241c', width: 794, background: '#fffdf8', border: '1px solid #c9bfa5', padding: '40px 46px', boxSizing: 'border-box', position: 'relative' }}>
      <div style={{ position: 'absolute', inset: 8, border: '1px solid #d8cfae', pointerEvents: 'none' }} />
      <div style={{ textAlign: 'center', marginBottom: 6 }}>
        <div style={{ width: 54, height: 54, border: `2px solid ${GOLD}`, borderRadius: '50%', margin: '0 auto 8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, color: GOLD }}>℞</div>
      </div>
      <h1 style={{ textAlign: 'center', margin: 0, fontSize: 24, letterSpacing: 1, color: '#4a3c22', fontVariant: 'small-caps' }}>{b.name}</h1>
      <div style={{ textAlign: 'center', fontSize: 11, color: '#7a6b4d', marginTop: 6, letterSpacing: 0.05 }}>{b.address}</div>
      <div style={{ textAlign: 'center', fontSize: 11, color: '#7a6b4d', letterSpacing: 0.05 }}>
        Telephone {b.phone} &nbsp;·&nbsp; GSTIN {b.gstin} &nbsp;·&nbsp; Drug Licence {b.drugLicenseRetail} / {b.drugLicenseWholesale}
      </div>
      <hr style={{ borderTop: `3px double ${GOLD}`, border: 'none', margin: '18px 0' }} />

      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, margin: '18px 0', color: '#4a3c22' }}>
        {[['Invoice Number', data.invNo], ['Date', data.date], ['Time', data.time], ['Payment', data.paymentMode]].map(([k, v]) => (
          <div key={k}>
            <span style={{ fontSize: 9.5, textTransform: 'uppercase', letterSpacing: 0.08, color: GOLD, display: 'block', marginBottom: 2 }}>{k}</span>
            {v}
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16, fontSize: 12.5 }}>
        <div>
          <span style={{ fontSize: 9.5, textTransform: 'uppercase', letterSpacing: 0.08, color: GOLD, display: 'block', marginBottom: 4 }}>Billed To</span>
          Mrs. {c.name}<br />Telephone: {c.phone}<br />On the prescription of {c.doctorRef}
        </div>
        <div style={{ textAlign: 'right' }}>
          <span style={{ fontSize: 9.5, textTransform: 'uppercase', letterSpacing: 0.08, color: GOLD, display: 'block', marginBottom: 4 }}>Served By</span>
          Cashier: {data.cashier}<br />Counter 1
        </div>
      </div>

      <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 8 }}>
        <thead>
          <tr>
            {['Particulars', 'Batch', 'Expiry', 'Qty', 'Rate', 'Disc.', 'GST', 'Amount'].map((h) => (
              <th key={h} style={{ textAlign: ['Qty', 'Rate', 'Disc.', 'GST', 'Amount'].includes(h) ? 'right' : 'left', fontSize: 10.5, letterSpacing: 0.04, textTransform: 'uppercase', color: '#6b5a38', padding: '6px 8px', borderTop: `1px solid ${GOLD}`, borderBottom: `1px solid ${GOLD}` }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.items.map((it, i) => (
            <tr key={i}>
              <td style={{ padding: 8, fontSize: 12, borderBottom: '1px solid #e6ddc4' }}>{it.name}</td>
              <td style={{ padding: 8, fontSize: 12, borderBottom: '1px solid #e6ddc4' }}>{it.batchNo}</td>
              <td style={{ padding: 8, fontSize: 12, borderBottom: '1px solid #e6ddc4' }}>{it.expiry}</td>
              <td style={{ padding: 8, fontSize: 12, borderBottom: '1px solid #e6ddc4', textAlign: 'right' }}>{it.quantity}</td>
              <td style={{ padding: 8, fontSize: 12, borderBottom: '1px solid #e6ddc4', textAlign: 'right' }}>{it.rate.toFixed(2)}</td>
              <td style={{ padding: 8, fontSize: 12, borderBottom: '1px solid #e6ddc4', textAlign: 'right' }}>{it.discountPercent}%</td>
              <td style={{ padding: 8, fontSize: 12, borderBottom: '1px solid #e6ddc4', textAlign: 'right' }}>{it.gstPercent}%</td>
              <td style={{ padding: 8, fontSize: 12, borderBottom: '1px solid #e6ddc4', textAlign: 'right' }}>{it.amount.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <div style={{ width: 290, fontSize: 12.5 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}><span>Subtotal</span><span>{r(data.subtotal)}</span></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}><span>Less: Discount</span><span>−{r(data.discountAmount)}</span></div>
          {data.isInterState ? (
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}><span>Add: IGST</span><span>{r(data.igst)}</span></div>
          ) : (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}><span>Add: CGST</span><span>{r(data.cgst)}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}><span>Add: SGST</span><span>{r(data.sgst)}</span></div>
            </>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}><span>Round Off</span><span>+{r(data.roundOff)}</span></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: `3px double ${GOLD}`, marginTop: 8, paddingTop: 10, fontSize: 17, fontWeight: 700, color: '#4a3c22' }}>
            <span>Total Payable</span><span>{r(data.grandTotal)}</span>
          </div>
          {data.dueAmount > 0 && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}><span>Amount Paid</span><span>{r(data.paidAmount)}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontWeight: 700, color: '#a33' }}><span>Balance Due</span><span>{r(data.dueAmount)}</span></div>
            </>
          )}
        </div>
      </div>
      <div style={{ marginTop: 12, fontSize: 12, fontStyle: 'italic', color: '#6b5a38', textAlign: 'center' }}>{data.amountInWords}</div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 34, paddingTop: 16, borderTop: '1px solid #c9bfa5', fontSize: 10.5, color: '#7a6b4d' }}>
        <div style={{ maxWidth: 220 }}>
          {data.terms}
          <div style={{ marginTop: 10 }}><InvoiceBankDetails business={b} labelColor={GOLD} valueColor="#7a6b4d" /></div>
        </div>
        <InvoiceQr upiId={b.upiId} payeeName={b.name} amount={data.grandTotal} invNo={data.invNo} fgColor="#4a3c22" labelColor="#7a6b4d" />
        <div style={{ textAlign: 'center' }}>
          <div>For {b.name}</div>
          <div style={{ marginTop: 36, borderTop: `1px solid ${GOLD}`, paddingTop: 4, width: 150, fontVariant: 'small-caps' }}>Authorised Signatory</div>
        </div>
      </div>
    </div>
  );
}
