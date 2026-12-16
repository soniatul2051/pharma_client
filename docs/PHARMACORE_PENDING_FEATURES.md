# PharmaCore — Pending Features (everything not FULLY done)

**Audit date:** 2026-11-29
Every **PARTIAL** and **MISSING** item, grouped by module, with what's left to build and whether it needs an external service/credential. Items marked **🔌 backend-ready** are the cheapest wins — the server logic is finished and correct; only a frontend is missing.

---

## 🔌 Backend-ready — needs ONLY a frontend (highest value / lowest risk)

| Feature | Module | What's pending | External dep |
|---|---|---|---|
| Journals / day book | Accounting | Journal entry list + create + view UI calling `/accounting/journal-entries` | none |
| Trial balance | Accounting | Trial-balance page + export calling `/accounting/reports/trial-balance` | none |
| Balance sheet | Accounting | Balance-sheet page calling `/accounting/reports/balance-sheet` | none |
| Bank reconciliation | Banking | Statement-import + auto/manual match UI calling `/accounting/bank-reconciliation/*` | none |
| Failed-transaction replay | Data Mgmt | Dead-letter list + replay/dismiss UI calling `/accounting/failed-transactions` | none |
| Outstanding payment reminders | CRM | A "Send reminder" button/binding to the existing `POST /notifications/reminders/payment-due` | (SMS key for real delivery) |
| Inventory overview page | Inventory | **Un-comment one nav line** (`navigation.ts:75`) — page already exists | none |

---

## PARTIAL — works, but incomplete

### Master Data
- **HSN codes** — add HSN master w/ HSN→GST-rate mapping/validation (tax-rate book isn't wired into billing).
- **Pricing rules** — general engine: price lists, customer-type/segment pricing, margin/markup rules.
- **Manufacturers / Categories / Units** — promote from free-text attributes to managed masters w/ CRUD + dropdowns (optional).

### Sales & POS
- **Sales orders** — core counter/B2B sales-order workflow outside the gated online-store/SFA module.
- **Secondary sales** — dedicated secondary-sales register + primary-vs-secondary reconciliation reporting.

### Accounting
- **Receipts** — general receipt voucher (capital/loan/other income into any ledger), numbering + print; lift the "amount ≤ outstanding due" restriction.
- **Payments** — general payment voucher for non-supplier ledgers; configurable payment mode (currently UPI-hardcoded for non-cash).
- **Credit notes** — true GST sales credit-note document (number, taxable/GST reversal breakup, invoice link, print).
- **Final accounts** — Balance-Sheet UI + unified final-accounts view; reconcile report-P&L vs ledger net income.

### Banking
- (Bank reconciliation UI — see 🔌 table.)

### GST & Taxation
- **GSTR-1** — true return (B2B/B2CL/B2CS/HSN/CDNR), return period, **GSTN-schema JSON**, filing. *(ext: GSP/GSTN API)*
- **GSTR-3B** — 3B structure (3.1 outward, 4 ITC, tax payable/cash ledger), return period. *(ext: GSP/GSTN API)*
- **e-way bills** — actual EWB generation (Part-A/B, transporter/vehicle, distance), number/validity, cancel/update. *(ext: NIC EWB / GSP API)*
- **e-invoicing** — production GSP credentials + per-provider field mapping; IRN-cancel flow; add role/feature guard on the route. *(ext: GSP creds)*
- **VAT** — apply to transactions + returns (⚪ largely obsolete post-GST).

### CRM
- **Outstanding reminders** — see 🔌 table (frontend trigger); also honor `communicationPreferences`; SMS delivery needs key.

### Communication
- **SMS** — set `SMS_PROVIDER_API_KEY` + DLT sender/template. *(ext: MSG91 + DLT)*
- **Home delivery** — customer-facing storefront + customer auth; third-party courier API; live tracking; customer status notifications. *(ext: courier API optional)*

### Customization
- **Invoice templates** — a real designer (create/edit, toggle fields, logo/branding); make the **server-side PDF honor the selected template** (currently only accent color).

### Data Management
- **Backup** — add a **restore** path (`mongorestore` endpoint/UI); enumerate R2 objects in `listBackups`.
- **Data corrections** — general record-edit/relink admin facility; price/cost correction tool. (Accounting dead-letter UI — see 🔌.)

### Enterprise
- **Headquarters** — explicit HQ designation + HQ-level consolidated dashboard/controls (optional; Owner already spans branches).
- **Multiple units (UOM)** — actually *use* `convertPackagingUnits()` in billing/purchase/stock; per-medicine conversion UI; multi-unit selection at sale/purchase.

### Administration
- **Payroll** — payslip PDF generation/download; statutory components (PF/ESI/TDS); salary disbursement step.
- **Audit trails** — system-wide data-change audit (who/when/before-after) over medicines/invoices/stock/pricing/users/settings; audit-query API + admin UI; actor/IP capture.

### Platform
- **API integrations** — implement the stubbed live API-native + Local-Agent connectors; add outbound/two-way push (currently inbound-only). *(ext: each ERP's API + creds)*

---

## MISSING — not implemented

### Sales & POS
- **Sales quotations** — quotation entity + CRUD + print/share + convert-to-invoice.
- **Sales delivery challans** — DC from invoice/order (can reuse `dispatchNote.ts`) w/ DC numbering.

### Inventory
- **Reserved inventory** — `reserved` qty on Batch (or Reservation collection); reserve/release; FEFO availability = qty − reserved; reserve on quote/online-order/Rx hold.

### Accounting
- **Opening balances** — first-class opening-balance voucher (per-account Dr/Cr as of cutover, balanced to equity/suspense).
- **Debit notes** — debit-note model/number/document w/ GST fields + original-purchase link + GSTR reflection.
- **Contra vouchers** — dedicated cash↔bank contra helper + numbering + UI.

### Banking
- **Connected banking** — live bank connectivity (Account Aggregator / bank API), real verification, auto statement/txn pull. *(ext: Setu/Finvu/Yodlee + creds)*
- **Post-dated cheques (PDC)** — PDC model (cheque no/date/party/status), maturity/clearing workflow, PDC register, ledger posting on clearance.
- **Payment gateway** — gateway integration (order create, collect, webhook capture/refund, ledger reconciliation). *(ext: Razorpay/Stripe/etc. + keys)*

### GST & Taxation
- **GSTR-9** — annual consolidation + schema + filing. *(ext: GSP/GSTN)*
- **GSTR-2A/2B reconciliation** — capture purchase GST, fetch 2A/2B, match GSTINs/invoices, ITC-mismatch report. *(ext: GSP/GSTN)*
- **GSTR-2** — purchase GST capture first (⚪ return itself suspended by GSTN).
- **TDS** — section master, deduction at payment, TDS payable ledger, 26Q/16A, challan tracking.
- **TCS** — rate/threshold config, collection u/s 206C, TCS payable ledger, 27EQ, challan tracking.
- **Prerequisite for all ITC work:** capture GST breakup on purchases/GRN (currently all-in landed cost).

### Pharmacy
- **Pharmanxt integration** — connector, auth, data mapping, UI, credentials. *(ext: Pharmanxt API spec + creds)*

### Reports
- **Custom report designer** — report-definition model + generic aggregation engine + builder UI + saved reports.

### Customization
- **Multiple invoice numbering series** — sequence route/controller/service + settings UI + invoice-create wiring (per branch / retail vs wholesale / GST vs non-GST / FY).

### Data Management
- **Database repair** — orphan cleanup, index rebuild, denormalized-counter recompute, consistency checks.
- **Duplicate master merging** — merge flow for customer/supplier/medicine/doctor (pick survivor, re-point FKs, merge balances, audit).
- **Inventory cost recalculation** — rebuild weighted-average/FIFO cost from purchase history; backfill historical cost/COGS.

### Enterprise
- **Multiple currencies** — currency master, base + transaction currency, exchange rates, per-document currency, conversion across invoices/payments/accounting/reports, de-hardcode ₹. *(ext: FX feed if live rates)*

### Administration
- **Transaction locking** — period/date lock (freeze closed periods vs backdated edits), per-record lock/unlock, admin freeze, lock-aware write validation.
- **Accountant access across companies** — multi-company membership per user, company switching, cross-company consolidated views. *(possibly ext: platform/identity service)*

### Platform
- **Multilingual support** — i18n framework, string externalization + catalogs, language switcher w/ persisted preference, locale-aware backend/number/date formatting, RTL if needed. *(ext: translation resources)*
- **Financial-year closing & rollover** — fiscal-year entity, year-end closing entries (P&L→retained earnings), opening-balance carry-forward, period lock after close, FY selection in reports.
