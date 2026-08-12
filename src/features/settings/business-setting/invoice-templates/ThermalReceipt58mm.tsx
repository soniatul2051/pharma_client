import type { SampleInvoice } from './sampleData';
import { InvoiceQr } from './InvoiceQr';

const dash = { borderTop: '1px dashed #000', margin: '5px 0' };
const row: React.CSSProperties = { display: 'flex', justifyContent: 'space-between' };

/**
 * FR-4.5: dedicated print template for 58mm thermal rolls — the narrower,
 * more common counter-printer width alongside the existing 80mm template.
 * 58mm paper has ~48mm of printable width once the printer's own side
 * margins are subtracted, so this drops the 3-column item table (no room
 * for Qty/Amt as separate columns at this width) in favor of a stacked
 * name/qty×rate/amount layout, and a smaller base font throughout.
 */
export default function ThermalReceipt58mm({ data }: { data: SampleInvoice }) {
  const b = data.business;
  const c = data.customer;

  return (
    <div style={{ width: 219, background: '#fff', padding: '3mm 2.5mm 6mm', fontFamily: "'Courier New','Consolas',monospace", color: '#000', fontSize: 9.5, lineHeight: 1.4, boxSizing: 'border-box' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: 0.3 }}>{b.name.toUpperCase()}</div>
        <div style={{ fontSize: 8 }}>
          {b.address}<br />
          Ph: {b.phone}<br />
          GSTIN: {b.gstin}
        </div>
      </div>
      <div style={dash} />
      <div>Inv: {data.invNo}</div>
      <div>{data.date} {data.time}</div>
      <div>Cust: {c.name}{c.phone ? ` (${c.phone})` : ''}</div>
      <div>Cashier: {data.cashier}</div>
      <div style={dash} />

      {data.items.map((it, i) => (
        <div key={i} style={{ marginBottom: 3 }}>
          <div style={{ fontWeight: 700, fontSize: 9 }}>{it.name.split(' (')[0]}</div>
          <div style={{ ...row, fontSize: 8.5 }}>
            <span>{it.quantity} x {it.rate.toFixed(2)}{it.discountPercent ? ` -${it.discountPercent}%` : ''}</span>
            <span>{it.amount.toFixed(2)}</span>
          </div>
        </div>
      ))}
      <div style={dash} />

      <div style={{ ...row, padding: '1px 0' }}><span>Subtotal</span><span>{data.subtotal.toFixed(2)}</span></div>
      <div style={{ ...row, padding: '1px 0' }}><span>Discount</span><span>-{data.discountAmount.toFixed(2)}</span></div>
      {data.isInterState ? (
        <div style={{ ...row, padding: '1px 0' }}><span>IGST</span><span>{data.igst.toFixed(2)}</span></div>
      ) : (
        <>
          <div style={{ ...row, padding: '1px 0' }}><span>CGST</span><span>{data.cgst.toFixed(2)}</span></div>
          <div style={{ ...row, padding: '1px 0' }}><span>SGST</span><span>{data.sgst.toFixed(2)}</span></div>
        </>
      )}
      <div style={{ ...row, padding: '1px 0' }}><span>Round Off</span><span>+{data.roundOff.toFixed(2)}</span></div>

      <div style={{ ...row, fontSize: 12, fontWeight: 700, borderTop: '1px dashed #000', borderBottom: '3px double #000', padding: '4px 0', marginTop: 3 }}>
        <span>TOTAL</span><span>Rs.{data.grandTotal.toFixed(2)}</span>
      </div>
      {data.dueAmount > 0 && (
        <>
          <div style={{ ...row, padding: '1px 0' }}><span>Paid</span><span>Rs.{data.paidAmount.toFixed(2)}</span></div>
          <div style={{ ...row, padding: '1px 0', fontWeight: 700 }}><span>DUE</span><span>Rs.{data.dueAmount.toFixed(2)}</span></div>
        </>
      )}

      <div style={dash} />
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <InvoiceQr upiId={b.upiId} payeeName={b.name} amount={data.grandTotal} invNo={data.invNo} size={56} labelColor="#333" />
      </div>
      <div style={dash} />
      <div style={{ textAlign: 'center', marginTop: 6, fontSize: 8.5 }}>
        <strong>THANK YOU — GET WELL SOON!</strong><br />
        Computer-generated receipt
      </div>
    </div>
  );
}
