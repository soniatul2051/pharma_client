import type { SampleInvoice } from './sampleData';
import { r } from './sampleData';
import { InvoiceQr } from './InvoiceQr';
import { InvoiceBankDetails } from './InvoiceBankDetails';

const TEAL = '#0d9488';
const INK = '#0f172a';

function Pill({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return <span style={{ display: 'inline-block', padding: '2px 10px', borderRadius: 999, background: '#ccfbf1', color: TEAL, fontSize: 10, fontWeight: 700, ...style }}>{children}</span>;
}

export default function WholesaleTealBanner({ data }: { data: SampleInvoice }) {
  const b = data.business;
  const c = data.customer;

  const td: React.CSSProperties = { padding: '5px 6px', textAlign: 'center', borderBottom: '1px solid #e2e8f0', fontSize: 10.5 };

  return (
    <div style={{ fontFamily: "'Segoe UI', Arial, sans-serif", color: INK, width: 1123, background: '#fff', boxSizing: 'border-box', display: 'flex', flexDirection: 'column' }}>
      <div style={{ background: TEAL, color: '#fff', padding: '22px 38px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ fontSize: 24, fontWeight: 800 }}>{b.name}</div>
          <div style={{ fontSize: 11, opacity: 0.9, marginTop: 2 }}>{b.address} · Ph. {b.phone}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <Pill style={{ background: '#fff', color: TEAL }}>WHOLESALE GST INVOICE</Pill>
          <div style={{ fontSize: 10.5, marginTop: 6, opacity: 0.9 }}>GSTIN {b.gstin} · D.L. {b.drugLicenseWholesale || b.drugLicenseRetail}</div>
        </div>
      </div>

      <div style={{ padding: '14px 38px 0', display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
        <div style={{ display: 'flex', gap: 24, fontSize: 11, color: '#334155', alignItems: 'center' }}>
          <div><Pill>Invoice</Pill> {data.invNo}</div>
          <div><Pill>Date</Pill> {data.date}</div>
          <div><Pill>Time</Pill> {data.time}</div>
          <div><Pill>Buyer</Pill> {c.name}{c.gstin ? ` · ${c.gstin}` : ''}</div>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 10.5 }}>
          <thead>
            <tr>
              {['#', 'Qty', 'Free', 'Pack', 'Product', 'HSN', 'Batch', 'Exp.', 'MRP', 'N.Rate', 'Rate', 'Dis%', 'GST%', 'Amount'].map((h) => (
                <th key={h} style={{ background: TEAL, color: '#fff', fontWeight: 600, padding: 6, textTransform: 'uppercase', fontSize: 9, letterSpacing: 0.3, textAlign: h === 'Product' ? 'left' : 'center' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.items.map((it, i) => (
              <tr key={i} style={i % 2 === 1 ? { background: '#f0fdfa' } : {}}>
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
                <td style={td}>{it.gstPercent.toFixed(2)}</td>
                <td style={{ ...td, fontWeight: 700 }}>{it.amount.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 'auto', gap: 20, paddingBottom: 16 }}>
          <div style={{ fontSize: 9.5, color: '#64748b', lineHeight: 1.6, maxWidth: 300 }}>
            {data.terms}<br /><br />
            <InvoiceBankDetails business={b} labelColor={TEAL} valueColor="#334155" />
          </div>
          <InvoiceQr upiId={b.upiId} payeeName={b.name} amount={data.grandTotal} invNo={data.invNo} fgColor={TEAL} />
          <div style={{ textAlign: 'right', fontSize: 11, color: '#334155' }}>For {b.name}<br /><br /><br />Authorised Signatory</div>
          <div style={{ textAlign: 'right', background: '#f0fdfa', borderRadius: 10, padding: '10px 16px' }}>
            <div style={{ fontSize: 10, color: TEAL, fontWeight: 700 }}>GRAND TOTAL</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: INK }}>{r(data.grandTotal)}</div>
            {data.dueAmount > 0 && (
              <div style={{ fontSize: 10, fontWeight: 700, color: '#c0392b', marginTop: 2 }}>Due: {r(data.dueAmount)}</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
