import type { SampleInvoice } from './sampleData';
import { InvoiceQr } from './InvoiceQr';
import { InvoiceBankDetails } from './InvoiceBankDetails';

const dash = { borderTop: '1px dashed #000', margin: '6px 0' };
const row: React.CSSProperties = { display: 'flex', justifyContent: 'space-between' };

export default function ThermalReceipt80mm({ data }: { data: SampleInvoice }) {
  const b = data.business;
  const c = data.customer;

  return (
    <div style={{ width: 302, background: '#fff', padding: '4mm 4mm 8mm', fontFamily: "'Courier New','Consolas',monospace", color: '#000', fontSize: 11, lineHeight: 1.45, boxSizing: 'border-box' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: 0.5 }}>{b.name.toUpperCase()}</div>
        <div style={{ fontSize: 9.5 }}>
          {b.address}<br />
          Ph: {b.phone} | GSTIN: {b.gstin}<br />
          Drug Lic: {b.drugLicenseRetail}/{b.drugLicenseWholesale}
        </div>
      </div>
      <div style={dash} />
      <div style={row}><span>Invoice: {data.invNo}</span></div>
      <div style={row}><span>Date: {data.date}</span><span>{data.time}</span></div>
      <div style={row}><span>Customer: {c.name}</span></div>
      <div style={row}><span>Ph: {c.phone}</span></div>
      <div style={row}><span>Dr. Ref: {c.doctorRef}</span></div>
      <div style={row}><span>Cashier: {data.cashier}</span><span>Mode: {data.paymentMode}</span></div>
      <div style={dash} />

      <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 4 }}>
        <thead>
          <tr>
            <th style={{ textAlign: 'left', fontSize: 9.5, borderBottom: '1px solid #000', paddingBottom: 3 }}>Item</th>
            <th style={{ textAlign: 'right', fontSize: 9.5, borderBottom: '1px solid #000', paddingBottom: 3 }}>Qty</th>
            <th style={{ textAlign: 'right', fontSize: 9.5, borderBottom: '1px solid #000', paddingBottom: 3 }}>Amt</th>
          </tr>
        </thead>
        <tbody>
          {data.items.map((it, i) => (
            <tr key={i}>
              <td style={{ fontSize: 10.5, padding: '3px 0', verticalAlign: 'top' }}>
                <div style={{ fontWeight: 700 }}>{it.name.split(' (')[0]}</div>
                <div style={{ fontSize: 9, color: '#333' }}>{it.batchNo} Exp {it.expiry} @{it.rate.toFixed(2)} {it.discountPercent ? `-${it.discountPercent}%` : ''}</div>
              </td>
              <td style={{ fontSize: 10.5, padding: '3px 0', textAlign: 'right', verticalAlign: 'top' }}>{it.quantity}</td>
              <td style={{ fontSize: 10.5, padding: '3px 0', textAlign: 'right', verticalAlign: 'top' }}>{it.amount.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div style={dash} />

      <div>
        <div style={{ ...row, padding: '2px 0' }}><span>Subtotal</span><span>{data.subtotal.toFixed(2)}</span></div>
        <div style={{ ...row, padding: '2px 0' }}><span>Discount</span><span>-{data.discountAmount.toFixed(2)}</span></div>
        {data.isInterState ? (
          <div style={{ ...row, padding: '2px 0' }}><span>IGST</span><span>{data.igst.toFixed(2)}</span></div>
        ) : (
          <>
            <div style={{ ...row, padding: '2px 0' }}><span>CGST</span><span>{data.cgst.toFixed(2)}</span></div>
            <div style={{ ...row, padding: '2px 0' }}><span>SGST</span><span>{data.sgst.toFixed(2)}</span></div>
          </>
        )}
        <div style={{ ...row, padding: '2px 0' }}><span>Round Off</span><span>+{data.roundOff.toFixed(2)}</span></div>
      </div>
      <div style={{ ...row, fontSize: 14, fontWeight: 700, borderTop: '1px dashed #000', borderBottom: '3px double #000', padding: '5px 0', marginTop: 4 }}>
        <span>TOTAL</span><span>Rs.{data.grandTotal.toFixed(2)}</span>
      </div>
      {data.dueAmount > 0 && (
        <>
          <div style={{ ...row, padding: '2px 0' }}><span>Paid</span><span>Rs.{data.paidAmount.toFixed(2)}</span></div>
          <div style={{ ...row, padding: '2px 0', fontWeight: 700 }}><span>BALANCE DUE</span><span>Rs.{data.dueAmount.toFixed(2)}</span></div>
        </>
      )}
      <div style={{ fontSize: 9.5, textAlign: 'center', marginTop: 4 }}>Rupees {data.amountInWords.replace(' Only', '')} Only</div>

      <div style={dash} />
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <InvoiceQr upiId={b.upiId} payeeName={b.name} amount={data.grandTotal} invNo={data.invNo} size={70} labelColor="#333" />
      </div>
      <div style={{ textAlign: 'center', marginTop: 6 }}>
        <InvoiceBankDetails business={b} labelColor="#555" valueColor="#000" fontSize={9} />
      </div>

      <div style={dash} />
      <div style={{ textAlign: 'center', marginTop: 10, fontSize: 10 }}>
        {data.terms}<br /><br />
        <strong>THANK YOU — GET WELL SOON!</strong><br />
        <span style={{ fontSize: 9.5 }}>Visit again · Computer-generated receipt</span>
      </div>
    </div>
  );
}
