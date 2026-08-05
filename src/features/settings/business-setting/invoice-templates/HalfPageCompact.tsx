import type { SampleInvoice } from './sampleData';
import { r } from './sampleData';
import { InvoiceQr } from './InvoiceQr';
import { InvoiceBankDetails } from './InvoiceBankDetails';

const INK = '#242424';
const LINE = '#ddd';

export default function HalfPageCompact({ data }: { data: SampleInvoice }) {
  const b = data.business;
  const c = data.customer;

  return (
    <div style={{ fontFamily: "'Segoe UI', Arial, sans-serif", color: INK, width: 794, background: '#fff', boxSizing: 'border-box', padding: '16px 22px', fontSize: 11 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: `2px solid ${INK}`, paddingBottom: 8 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 800 }}>{b.name}</div>
          <div style={{ fontSize: 9.5, color: '#555', marginTop: 2 }}>{b.address}</div>
          <div style={{ fontSize: 9.5, color: '#555' }}>{b.phone} · GSTIN {b.gstin} · Lic {b.drugLicenseRetail}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 13, fontWeight: 800 }}>RETAIL INVOICE</div>
          <div style={{ fontSize: 10 }}>{data.invNo} · {data.date} {data.time}</div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, margin: '6px 0', color: '#444' }}>
        <span>Customer: <strong>{c.name}</strong> ({c.phone})</span>
        <span>Cashier: {data.cashier} · {data.paymentMode}</span>
      </div>

      <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 4 }}>
        <thead>
          <tr>
            {['Item', 'Batch/Exp', 'Qty', 'Rate', 'Disc', 'GST', 'Amount'].map((h) => (
              <th key={h} style={{ textAlign: h === 'Item' || h === 'Batch/Exp' ? 'left' : 'right', fontSize: 9.5, textTransform: 'uppercase', color: '#666', padding: '3px 4px', borderBottom: `1.5px solid ${INK}` }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.items.map((it, i) => (
            <tr key={i}>
              <td style={{ padding: '3px 4px', fontSize: 10, borderBottom: `1px solid ${LINE}` }}>{it.name}</td>
              <td style={{ padding: '3px 4px', fontSize: 9.5, color: '#666', borderBottom: `1px solid ${LINE}` }}>{it.batchNo}/{it.expiry}</td>
              <td style={{ padding: '3px 4px', fontSize: 10, borderBottom: `1px solid ${LINE}`, textAlign: 'right' }}>{it.quantity}</td>
              <td style={{ padding: '3px 4px', fontSize: 10, borderBottom: `1px solid ${LINE}`, textAlign: 'right' }}>{it.rate.toFixed(2)}</td>
              <td style={{ padding: '3px 4px', fontSize: 10, borderBottom: `1px solid ${LINE}`, textAlign: 'right' }}>{it.discountPercent}%</td>
              <td style={{ padding: '3px 4px', fontSize: 10, borderBottom: `1px solid ${LINE}`, textAlign: 'right' }}>{it.gstPercent}%</td>
              <td style={{ padding: '3px 4px', fontSize: 10, borderBottom: `1px solid ${LINE}`, textAlign: 'right', fontWeight: 700 }}>{it.amount.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 20, alignItems: 'center', marginTop: 6 }}>
        <InvoiceQr upiId={b.upiId} payeeName={b.name} amount={data.grandTotal} invNo={data.invNo} size={58} labelColor="#777" />
        <div style={{ width: 230, fontSize: 10.5 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 0' }}><span>Subtotal</span><span>{r(data.subtotal)}</span></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 0' }}><span>Discount</span><span>-{r(data.discountAmount)}</span></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 0' }}>
            <span>{data.isInterState ? 'IGST' : 'CGST + SGST'}</span>
            <span>{r(data.isInterState ? data.igst : data.cgst + data.sgst)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 0' }}><span>Round Off</span><span>+{r(data.roundOff)}</span></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: `2px solid ${INK}`, marginTop: 3, paddingTop: 4, fontSize: 13, fontWeight: 800 }}>
            <span>Total</span><span>{r(data.grandTotal)}</span>
          </div>
          {data.dueAmount > 0 && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 0' }}><span>Paid</span><span>{r(data.paidAmount)}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 0', fontWeight: 800, color: '#c0392b' }}><span>Balance Due</span><span>{r(data.dueAmount)}</span></div>
            </>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 9, color: '#777', marginTop: 8, borderTop: `1px dashed ${LINE}`, paddingTop: 6 }}>
        <div style={{ maxWidth: 420 }}>{data.terms}</div>
        <InvoiceBankDetails business={b} labelColor="#999" valueColor="#555" fontSize={9} />
      </div>
    </div>
  );
}
