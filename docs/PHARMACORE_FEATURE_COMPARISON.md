# PharmaCore — Feature Comparison vs. Standard Pharmacy-ERP Checklist

**Audit date:** 2026-11-29
This maps every checklist feature to what PharmaCore actually ships, against the capability a mature Indian pharmacy/distribution ERP (Marg, Vyapar, Tally-with-pharma, Visual Infosoft, etc.) is typically expected to provide.

**Status key:** ✅ FULLY · 🟡 PARTIAL · ❌ MISSING · ⚪ N/A · 🔌 = finished backend, frontend missing

| # | Module / Feature | PharmaCore | Typical ERP expectation | Gap |
|---|---|:--:|---|---|
| **1** | **Master Data** | | | |
| 1.1 | Products / Medicines | ✅ | Full item master w/ batches, HSN, schedule, FEFO | Meets / exceeds |
| 1.2 | Branches / locations | ✅ | Multi-location masters | Meets |
| 1.3 | Discounts / schemes | ✅ | Scheme engine | Meets / exceeds |
| 1.4 | HSN codes | 🟡 | HSN master w/ HSN→GST mapping | No HSN→rate master; flat per-item GST% |
| 1.5 | Pricing rules | 🟡 | Price lists, customer-type pricing, margin rules | Only wholesale bulk tier |
| 1.6 | Manufacturers master | 🟡 | Managed manufacturer entity | Free-text attribute only |
| 1.7 | Categories master | 🟡 | Managed category tree | Free-text attribute only |
| 1.8 | Units master | 🟡 | Central UOM master | Per-item field only |
| **2** | **Sales & POS** | | | |
| 2.1 | Counter billing / POS | ✅ | Fast POS w/ scheme, split pay | Exceeds (offline + narcotics + Rx + loyalty) |
| 2.2 | GST invoicing | ✅ | GST invoice lifecycle | Meets / exceeds |
| 2.3 | Sales returns | ✅ | Return w/ stock + ledger reversal | Meets |
| 2.4 | Barcode billing | ✅ | Barcode lookup + label print | Meets |
| 2.5 | Sales orders | 🟡 | Counter/B2B order→invoice | Only inside gated online-store/SFA |
| 2.6 | Secondary sales | 🟡 | Primary vs secondary reconciliation | SFA tracking only |
| 2.7 | Sales quotations | ❌ | Quote → convert to invoice | Not implemented |
| 2.8 | Delivery challans (sales) | ❌ | DC from invoice/order | Infra exists, not wired to sales |
| **3** | **Purchase** | | | |
| 3.1 | Purchase orders / GRN | ✅ | PO lifecycle + goods receipt | Meets / exceeds |
| 3.2 | Supplier invoices | ✅ | Supplier bill entry + payables | Meets (+ supplier portal) |
| 3.3 | AI / one-click bill import | ✅ | (rare) OCR purchase-bill → stock | **Exceeds — standout** |
| 3.4 | Purchase analytics | ✅ | Spend by supplier/item | Meets |
| 3.5 | Auto-reordering | ✅ | Reorder suggestions | Meets (fixed heuristic) |
| **4** | **Inventory** | | | |
| 4.1 | Stock ledger | ✅ | Per-movement ledger | Meets / exceeds |
| 4.2 | Expiry management | ✅ | Near-expiry + supplier returns + disposal | Exceeds |
| 4.3 | Dead / slow / fast movers | ✅ | Movement analysis | Meets |
| 4.4 | Low-stock / shortages | ✅ | Reorder alerts | Meets |
| 4.5 | Blocked / quarantine stock | 🟡 | Quarantine + blocked-stock report | Works via recall/cold-chain; no unified view |
| 4.6 | Min & max stock | 🟡 | Min + max levels | Min only; no max |
| 4.7 | Reserved / allocated stock | ❌ | Reserve on order/quote | Not implemented |
| **5** | **Accounting** | | | |
| 5.1 | Journals / day book | 🔌 | Double-entry journals | **Backend done, no UI** |
| 5.2 | Trial balance | 🔌 | Trial balance | **Backend done, no UI** |
| 5.3 | P&L | ✅ | P&L statement | Meets (+ Tally export) |
| 5.4 | Balance sheet | 🔌 | Balance sheet | **Backend done, no UI** |
| 5.5 | Receipts | 🟡 | Receipt voucher (any ledger) | Customer-dues only |
| 5.6 | Payments | 🟡 | Payment voucher (any ledger) | Supplier-dues + expenses only |
| 5.7 | Credit notes | 🟡 | GST credit-note doc | Sales-return relabel only |
| 5.8 | Opening balances | ❌ | Opening-balance vouchers | Stock/party import only |
| 5.9 | Debit notes | ❌ | GST debit-note doc | Not implemented |
| 5.10 | Contra vouchers | ❌ | Cash↔bank contra | Only via UI-less journal |
| **6** | **Banking** | | | |
| 6.1 | Bank reconciliation | 🔌 | Statement import + match | **Backend done, no UI** |
| 6.2 | Connected banking | ❌ | Account-aggregator feed | Manual registry only |
| 6.3 | Post-dated cheques | ❌ | PDC register + clearing | Not implemented |
| 6.4 | Payment gateway | ❌ | Online collect/refund | Manual capture only |
| **7** | **GST & Taxation** | | | |
| 7.1 | e-invoicing (IRN/QR) | ✅ | IRN/QR generation | Meets (needs prod GSP creds) |
| 7.2 | GSTR-1 | 🟡 | Filing-ready GSTR-1 | Rate-wise summary only |
| 7.3 | GSTR-3B | 🟡 | 3B w/ ITC + tax payable | Outward totals only |
| 7.4 | e-way bills | 🟡 | EWB generation (NIC) | Export dataset only |
| 7.5 | VAT | ⚪ | (legacy) | Reference catalog; obsolete post-GST |
| 7.6 | GSTR-2 | ⚪ | (suspended) | No inward GST data |
| 7.7 | GSTR-9 | ❌ | Annual return | Not implemented |
| 7.8 | GSTR-2A/2B reconciliation | ❌ | ITC match vs portal | Not implemented |
| 7.9 | TDS | ❌ | TDS deduction + 26Q | Not implemented |
| 7.10 | TCS | ❌ | TCS u/s 206C + 27EQ | Not implemented |
| **8** | **CRM** | | | |
| 8.1 | Customer analytics | ✅ | Segments, dues, history | Meets / exceeds |
| 8.2 | Loyalty | ✅ | Points + tiers | Exceeds |
| 8.3 | Promotions / campaigns | ✅ | Segment campaigns | Meets (channel config pending) |
| 8.4 | Outstanding reminders | 🟡 | Due reminders | Backend done, no UI trigger + SMS off |
| **9** | **Pharmacy** | | | |
| 9.1 | Prescription management | ✅ | Rx capture + refills | Meets / exceeds |
| 9.2 | Pharmanxt integration | ❌ | (vendor-specific) | Not implemented |
| **10** | **Communication** | | | |
| 10.1 | Email | ✅ | Transactional email | Meets (configured) |
| 10.2 | In-app alerts | ✅ | Alert center | Meets |
| 10.3 | SMS | 🟡 | SMS delivery | Coded; needs key + DLT |
| 10.4 | Home delivery | 🟡 | Delivery mgmt | Staff scope; no storefront/courier API |
| **11** | **Reports** | | | |
| 11.1–5 | Sales/Purchase/Stock/Financial/Mgmt | ✅ | Standard report pack | Meets (+ Tally XML) |
| 11.6 | Custom report designer | ❌ | Report builder | Not implemented |
| **12** | **Customization** | | | |
| 12.1 | Barcode designer | ✅ | Label designer | Meets |
| 12.2 | Import templates | ✅ | Mapped bulk import | Meets |
| 12.3 | Invoice templates | 🟡 | Template designer | Picker only; server PDF layout gap |
| 12.4 | Multiple numbering series | ❌ | Series per branch/type/FY | Single hardcoded series |
| **13** | **Data Management** | | | |
| 13.1 | Backup | ✅ | Backup + restore | Backup only — **no restore** |
| 13.2 | Data corrections | 🟡 | Record correction tools | Domain tools only; no accounting UI |
| 13.3 | Database repair | ❌ | Integrity/repair tools | Not implemented |
| 13.4 | Duplicate merging | ❌ | Master merge | Prevention only |
| 13.5 | Inventory cost recalc | ❌ | Cost recompute | Not implemented |
| **14** | **Enterprise** | | | |
| 14.1 | Multiple branches | ✅ | Multi-branch | Meets / exceeds |
| 14.2 | Warehouses | ✅ | Warehouse locations | Meets |
| 14.3 | Headquarters | 🟡 | HQ consolidation | Implicit via Owner/Business |
| 14.4 | Multiple units | 🟡 | Active UOM conversion | Stored, not used in txns |
| 14.5 | Multiple currencies | ❌ | Multi-currency | INR hardcoded |
| **15** | **Administration** | | | |
| 15.1 | Payroll | 🟡 | Payroll + payslips | Engine only; no payslip/statutory |
| 15.2 | Audit trails | 🟡 | System-wide change log | Auth events only |
| 15.3 | Transaction locking | ❌ | Period lock | Implicit immutability only |
| 15.4 | Accountant cross-company | ❌ | Multi-company access | Single company per user |
| **16** | **Platform** | | | |
| 16.1 | API integrations | 🟡 | Live ERP connectors | File-drop only; API/agent stubs |
| 16.2 | Multilingual | ❌ | i18n | English only |
| 16.3 | Financial-year closing | ❌ | Year-end close + rollover | Perpetual ledger, no close |

## Headline reading of the comparison

- **Where PharmaCore meets or beats a standard pharmacy ERP:** Master data, POS/billing, purchase + GRN, inventory/expiry, reports, CRM/loyalty, prescriptions, e-invoicing — all strong, several **exceed** typical products (AI bill import, offline POS, cold chain, recall, supplier portal, SFA).
- **Where it looks behind but mostly isn't:** Accounting, Banking (reconciliation) — the *logic is built and correct*; only the **UI is missing** (🔌). Closing these is disproportionately high-value for the effort.
- **Genuine functional gaps:** GST returns/filing, TDS/TCS, PDC, payment gateway, multi-currency, multilingual, FY closing, custom report designer, duplicate merging, cost recalculation, backup restore, sales quotations/challans.
