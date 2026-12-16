# PharmaCore — Complete Feature Audit

**Audit date:** 2026-11-29
**Scope:** `pharma_client/` (React 19 + Vite + TS), `pharma_backend/` (Express 5 + Mongoose), `ai-service/` (Gemini microservice). `mobile/` explicitly excluded.
**Method:** Static code inspection of models, routes, controllers, services (backend) and routes, nav, pages, API clients (frontend). Evidence is cited by `file:line` where available. No application source was modified during the audit.

## Legend

| Status | Meaning |
|---|---|
| **FULLY** | Implemented end-to-end (frontend + backend) and usable today |
| **PARTIAL** | Works but incomplete — missing a sub-capability, a channel, or (commonly) a frontend for a finished backend |
| **MISSING** | No meaningful implementation |
| **N/A** | Not applicable to this product / obsolete |

> **Cross-cutting isolation note:** Every backend module enforces `businessId` tenant scoping on every query; invoicing and stock are additionally branch-scoped (`requireBranchAccess` + `activeBranchId`). RBAC is enforced via `authorizeRole` + `requirePermission(RESOURCE, ACTION)`; feature-gating via `requireFeature` + the frontend `featureRegistry`/navigation. This is consistent and solid across all inspected modules.

---

## ⭐ THE HEADLINE FINDING

**A complete double-entry Accounting + Bank-Reconciliation backend exists but has ZERO frontend.**

Chart of accounts, journals (balanced Dr=Cr enforced), trial balance, balance sheet, day/cash book, bank-statement import with auto-matching, and a failed-transaction dead-letter replay queue are all implemented and ledger-correct in `pharma_backend/src/modules/accounting/*`. But there is **no route** (`pharma_client/src/app/routes.tsx`), **no nav item** (`pharma_client/src/app/navigation.ts`), and **no client API module calls any `/accounting/*` endpoint** (grep `/accounting` in client = 0 matches). The `accounting_ui` flag (`featureRegistry.ts:646`) advertises "P&L, Trial Balance, Balance Sheet, GST reports, and cash/bank ledger views" — but the Reports page renders only P&L/Sales/Purchases/Stock/Movers/Branches.

**Implication:** a large slice of the "accounting/banking" gap is a *frontend-only* gap over finished, correct backend logic — the single highest-value, lowest-risk area of pending work.

---

## MODULE 1 — Master Data

| Feature | Status | Evidence / Notes |
|---|---|---|
| Products / Medicines | **FULLY** | `medicine/` module: CRUD + soft-delete, FEFO batches, unified stock ledger, substitutes, supplier price history, expiry/low-stock alerts, queued bulk import/export. UI: `Medicines.tsx`, `MedicineFormDrawer`, `BatchesDrawer`, `StockLedgerTab`, `GlobalCatalogDrawer`. |
| Branches | **FULLY** | `branch/` CRUD + logo + per-branch analytics; `enforcePlanLimit("branches")`; active-branch switching across app. |
| Discounts (schemes) | **FULLY** | `scheme/` Buy-X-Get-Y + quantity-slab %, per-medicine/category, date-ranged; applied consistently in POS preview and server bill. |
| HSN codes | **PARTIAL** | `hsnCode` free-text per medicine → flows to invoice line items + print. `tax.model.ts` has an HSN field but is "reference-only — NOT wired into GST calc". No HSN→GST-rate master. |
| Pricing rules | **PARTIAL** | Only the wholesale bulk tier (`wholesalePrice`/`wholesaleMinQty`) + per-batch MRP. No price lists, customer-type/segment pricing, or margin rules. |
| Manufacturers (master) | **PARTIAL** | Exists as a free-text `manufacturer` field (searchable/filterable) but **not** a managed entity — no model/route/CRUD page. |
| Categories (master) | **PARTIAL** | Free-text `category` field drives schemes + export filters, but **not** a managed entity. |
| Units (master) | **PARTIAL** | `unit` field + per-medicine `unitConversions[]` exist; no central Unit master. |

---

## MODULE 2 — Sales & POS

| Feature | Status | Evidence / Notes |
|---|---|---|
| Counter billing / POS | **FULLY** | `billing/Billing.tsx`: search/browse, live scheme preview, narcotics capture (Sch H1/X), Rx enforcement, expired-stock admin override, loyalty redeem, insurance co-pay, drug-interaction check, split payments, hold/resume, **offline queue + auto-sync**, print/WhatsApp/email, POS attendance. |
| Invoicing | **FULLY** | `invoice/` transaction-wrapped: FEFO deduction, CGST/SGST/IGST (inter-state aware), payment splits, loyalty, credit-limit, salesman commission, accounting journal post; cancel w/ restock+reversal; public share viewer. |
| Sales returns | **FULLY** | `createSalesReturn`: qty validation, restock, refund split (due vs cash), customer-due offset, journal reversal. |
| Barcode scanning | **FULLY** | Label design/print (CODE128 + QR, A4/thermal) + barcode lookup at billing (keyboard-wedge scanners). |
| Orders (sales) | **PARTIAL** | Full lifecycle (placed→packed→out_for_delivery→delivered) exists but **only inside the gated Online Store & SFA module**; no standalone counter/B2B sales order. |
| Secondary sales | **PARTIAL** | SFA target/incentive tracking (primary/secondary/POB) + field-rep order capture; no secondary-sales reconciliation register outside SFA. |
| Quotations (sales) | **MISSING** | No sales-quotation entity. "Quotation" in the code = supplier RFQ. Nearest analog is POS "Hold Sale" (draft invoice). No quote→invoice conversion. |
| Delivery challans (sales) | **MISSING** | Challan PDF infra (`dispatchNote.ts`) exists but is wired only to stock-transfer + purchase-return. No sales delivery challan from an invoice/order. |

---

## MODULE 3 — Purchase

| Feature | Status | Evidence / Notes |
|---|---|---|
| Supplier invoices / Purchase Orders | **FULLY** | `purchase-order/` full lifecycle DRAFT→ORDERED→PARTIALLY_RECEIVED→RECEIVED; GRN stock-in, partial receipts, purchase returns + printable challan, supplier payables; supplier-submitted invoices reviewed by staff. |
| One-click purchase import (AI bill import) | **FULLY** | `ai-bill-import/` image/PDF → AI extract → match → review → confirm → creates PO + `receiveGoods()` per line. Idempotency, retries, duplicate-invoice detection, plan limits, R2 storage, realtime emits. **(Competitive advantage.)** |
| Purchase analytics | **FULLY** | `/reports/purchases` supplier + medicine spend aggregation; vendor performance; scheduled report email. Minor: spend derived from PO order value, not GRN-received value. |
| Reordering | **FULLY** | `autoReorder.service.ts`: auto-draft POs on low stock (never auto-sent — Admin approval gates DRAFT→ORDERED); daily cron + manual trigger. Uses `lowStockThreshold` as reorder point; restock = fixed 2× heuristic. |

---

## MODULE 4 — Inventory

| Feature | Status | Evidence / Notes |
|---|---|---|
| Stock ledgers | **FULLY** | `stockAdjustment.model.ts` unified movement ledger w/ running balances (opening, sale, return, receipt, write-off, damage, theft, recount, transfer…). Self-auditing. |
| Expired inventory | **FULLY** | `expiry-return/` near-expiry buckets (30/60/90/180), full supplier-return state machine w/ credit-note settlement, compliant disposal w/ witness/certificate. FEFO blocks expired unless audited admin override. |
| Dead inventory | **FULLY** | `/reports/movers` dead-stock (in stock, zero sales this period) + fast/slow movers. (Not aging-based or ₹-valued.) |
| Shortages (low stock) | **FULLY** | `findLowStock` + alerts + dashboard counts; feeds auto-reorder. Oversell hard-blocked at sale (409). No unmet-demand/backorder tracking. |
| Blocked inventory | **PARTIAL** | Block mechanism is real & enforced (`isRecalled`, `isTemperatureExcursion` excluded by FEFO; recall quarantine + cold-chain excursion work end-to-end). No unified "blocked inventory" view/report; no generic manual block/release; whole-batch boolean only. |
| Minimum & maximum stock limits | **PARTIAL** | Minimum (`lowStockThreshold`) fully wired. **Maximum entirely absent** — no max field, overstock alert, or max-level reorder target. Min is business-wide, not per-branch. |
| Reserved inventory | **MISSING** | No `reserved`/allocated field on Batch; online/SFA orders deduct stock only at dispatch, never held. No reservation on quote/order/Rx hold. |

> **Navigation gap (not functional):** a dedicated Inventory overview page exists (`inventory/pages/Inventory.tsx` + `/inventory/overview`) but its nav link is **commented out** at `navigation.ts:75` — reachable only by direct URL. Inventory is instead surfaced via Medicines page tabs.

---

## MODULE 5 — Accounting  *(see headline finding)*

| Feature | Status | Evidence / Notes |
|---|---|---|
| Journals | **PARTIAL** (backend FULLY, **no UI**) | `GET/POST /accounting/journal-entries`; balanced Dr=Cr enforced; auto-post retry queue + dead-letter. Nothing in the client calls it. |
| Trial balance | **PARTIAL** (backend FULLY, **no UI**) | `GET /accounting/reports/trial-balance` correct as-of balance over live ledger. No page/export. |
| Final accounts (P&L + Balance Sheet) | **PARTIAL** | P&L is full-stack (Reports tab + Excel/CSV/PDF/Tally-XML export). **Balance Sheet backend exists** (`getBalanceSheet`) but has **no UI**. P&L (invoice-derived) and ledger-derived net income can diverge — no reconciliation. |
| Receipts (money in) | **PARTIAL** | Customer-dues collection only (`recordPayment`, FIFO allocation, posts Dr Cash/Bank Cr AR). No general receipt voucher (capital/loan/other income); blocked when amount > outstanding due. |
| Payments (money out) | **PARTIAL** | Supplier-dues payment + expenses post to ledger. No general payment voucher for non-supplier ledgers; non-cash mode hardcoded to UPI. |
| Credit notes | **PARTIAL** | Sales returns relabeled "credit_note" in the compliance archive; expiry-return supplier credit notes tracked. No true GST sales credit-note doc (number, GST reversal breakup, print). |
| Opening balances | **MISSING** | No GL opening-balance voucher. Only adjacencies: opening-stock posting + party opening balances via bulk CSV import. |
| Debit notes | **MISSING** | No debit-note document. Only purchase-return ledger posting (not a GST debit note). |
| Contra vouchers | **MISSING** | No dedicated contra; cash↔bank transfer possible only via the (UI-less) generic journal entry. |

---

## MODULE 6 — Banking

| Feature | Status | Evidence / Notes |
|---|---|---|
| Bank reconciliation | **PARTIAL** (backend FULLY, **no UI**) | `bankReconciliation.service.ts`: CSV/XLSX import w/ multi-bank column aliases, auto-match by amount ±3-day window vs ledger, manual candidate picker ±14 days. No import/match UI. |
| Connected banking | **MISSING** | Bank module is a manual multi-account registry; `verifyBankAccount` just flips a status (no penny-drop/API). Needs Account Aggregator / bank API. |
| Post-dated cheques (PDC) | **MISSING** | No PDC/cheque handling; `PaymentMode` has no cheque mode. |
| Payment integration (gateway) | **MISSING** | Manual payment capture only; UPI/CARD are labels. No Razorpay/Stripe/Paytm/PhonePe SDK, webhook, or keys. |

---

## MODULE 7 — GST & Taxation

| Feature | Status | Evidence / Notes |
|---|---|---|
| e-invoicing (IRN/QR) | **FULLY** | `POST /invoices/:id/e-invoice`: validates B2B/seller GSTIN, builds IRP INV-01 JSON, POSTs to GSP, deterministic dev-mode fake IRN when keys absent; UI button + IRN badge + QR. Needs prod GSP creds; no IRN-cancel flow; route lacks explicit role guard. |
| GSTR-1 | **PARTIAL** | Rate-wise outward-supply summary tab. No B2B/B2C split, HSN/CDNR, return period, GSTN JSON, or filing. |
| GSTR-3B | **PARTIAL** | Same combined summary; outward totals only — no ITC/inward, net tax payable, or RCM. |
| e-way bills | **PARTIAL** | Export tab lists ≥₹50k invoices w/ HSN; display/dataset only — no EWB number, Part-A/B, transporter, or NIC generation. |
| VAT | **PARTIAL / N/A** | VAT is one reference `TaxClass` + calculator; not applied to transactions. Largely obsolete for pharma post-GST. |
| GSTR-2 | **MISSING / N/A** | No purchase-side return; GRN carries no GST breakup so inward GST data doesn't exist. (Statutory GSTR-2 suspended by GSTN since 2017.) |
| GSTR-9 (annual) | **MISSING** | No annual-return consolidation. |
| GSTR-2A/2B reconciliation | **MISSING** | No 2A/2B pull or purchase-vs-portal ITC match; no inward GST data to reconcile. |
| TDS | **MISSING** | No TDS section master, deduction at payment, ledger, or returns (26Q/16A). |
| TCS | **MISSING** | No TCS collection u/s 206C, ledger, or returns (27EQ). |

> **ITC prerequisite:** purchase/GRN posts an all-in landed cost with **no GST breakup** (`journal.service.ts:266`). Capturing inward GST is a precondition for GSTR-2, 2A/2B reconciliation, and proper 3B ITC.

---

## MODULE 8 — CRM

| Feature | Status | Evidence / Notes |
|---|---|---|
| Customer analytics | **FULLY** | Stats, pending-dues (by amount/age), ad-hoc + purchase-history segmentation, loyalty-tier counts, referral tracking, queued export. (`getStats.payable` hardcoded 0 — no advance/credit-balance concept; customers are business-level, no branch dimension.) |
| Loyalty rewards | **FULLY** | 4 tiers, tier-based earn, 1pt=₹1 redemption, 50pt referral bonus; wired atomically into billing. No points expiry. |
| Sales promotions | **FULLY** | Scheme engine (folded into POS/GST billing) + segment-targeted SMS/WhatsApp/email campaigns w/ per-recipient delivery stats. |
| Outstanding reminders | **PARTIAL** | Backend complete (dues ledger, `dispatchPaymentDueReminders`, manual endpoint, daily cron). **No frontend trigger/button**; SMS channel unconfigured; cron doesn't run locally (Redis disabled); doesn't check `communicationPreferences`. |

---

## MODULE 9 — Pharmacy

| Feature | Status | Evidence / Notes |
|---|---|---|
| Prescription management | **FULLY** | Rx upload (B2 storage) + link to invoice, per-customer Rx history, refill-due tracking + reminders, patient allergy/interaction flagging enforced at billing. (Interaction check is name/generic substring, not a clinical DDI DB.) |
| Pharmanxt integration | **MISSING** | Zero source matches. Generic sync/connector framework exists but no Pharmanxt connector, auth, mapping, UI, or creds. |

> Pharmacy-domain compliance features (narcotics/Schedule H1/X capture, cold-chain excursion, recall/quarantine, expiry disposal) are implemented — see Competitive Advantages.

---

## MODULE 10 — Communication

| Feature | Status | Evidence / Notes |
|---|---|---|
| Email | **FULLY + CONFIGURED** | Nodemailer + Gmail SMTP, credentials populated; used by alerts, campaigns, receipts, scheduled report emails. |
| Warning alerts | **FULLY** | Role-targeted in-app bell (60s poll) + email for low-stock/expiry; manual dispatch from UI. Unattended daily cron needs Redis (disabled locally). |
| SMS | **PARTIAL** | Full MSG91 send path coded but `SMS_PROVIDER_API_KEY` empty → console-logs in dev, fails in prod. Needs key + DLT sender/template. |
| Home delivery | **PARTIAL** | Full staff-operated delivery lifecycle (address, partner assignment, status, fulfill→invoice). No customer-facing storefront; delivery partner is an internal user; no courier API / GPS / customer notifications. |

> WhatsApp (Meta Cloud API) send path is also coded but unconfigured (`WHATSAPP_PROVIDER_API_KEY` empty) and lacks template management.

---

## MODULE 11 — Reports

| Feature | Status | Evidence / Notes |
|---|---|---|
| Sales reports | **FULLY** | Revenue/units/avg-bill KPIs, by-day/branch/top-medicine, filterable. |
| Purchase reports | **FULLY** | Supplier + medicine spend analytics. |
| Inventory reports | **FULLY** | Stock valuation by category/branch + low-stock/expiry counts + fast/slow/dead movers. |
| Financial reports | **FULLY** | P&L for any range/branch; Excel/CSV/PDF/**Tally-XML** export; scheduled weekly email. |
| Management reports | **FULLY** | Branch-performance comparison + exec dashboard + salesman commission. Fixed set (not user-definable). |
| Custom report designer | **MISSING** | No report builder, column/filter picker, or saved custom reports. Fixed 6-tab catalog only. |

---

## MODULE 12 — Customization

| Feature | Status | Evidence / Notes |
|---|---|---|
| Barcode designer | **FULLY** | Set/generate barcode, CODE128/QR/both, A4 multi-up / thermal / custom sizes, copies, persisted defaults. (Minor: MRP field never passed to label; one SKU at a time.) |
| Template imports | **FULLY** | Reusable Excel-mapper + queued import/export w/ progress/cancel/error list across Medicines/Customers/Doctors/Suppliers; idempotent. |
| Invoice designer / templates | **PARTIAL** | 13 preset templates w/ gallery picker + faithful client-side print. **No designer** (can't create/edit/toggle fields). Server-side PDF ignores template layout (only maps 4 keys to an accent color) — shared/downloaded PDFs don't match the on-screen template. |
| Multiple invoice numbering series | **MISSING** | Generic `sequence` model supports prefix/start/padding, but invoices use ONE hardcoded `INV` series; no route/controller/UI, no per-branch/type/FY series. |

---

## MODULE 13 — Data Management

| Feature | Status | Evidence / Notes |
|---|---|---|
| Backup | **FULLY** (no restore) | `mongodump` gzip archive, optional AES-256-GCM encryption, optional R2 offsite upload, retention pruning; manual + scheduled 3AM. **No restore path** (no `mongorestore` endpoint/UI); `listBackups` reads local disk only. |
| Data corrections | **PARTIAL** | Real audited flows for inventory (stock adjustments w/ reason) + accounting dead-letter replay/reconcile (**backend-only, no UI**) + returns. No general-purpose record-edit/relink facility. |
| Database repair | **MISSING** | No integrity/reindex/orphan-cleanup/counter-recompute tooling. (Atlas is managed, reducing need.) |
| Duplicate master merging | **MISSING** | Only duplicate *prevention* via idempotent import upserts. No merge flow (pick survivor, re-point FKs, merge balances). |
| Inventory cost recalculation | **MISSING** | Static per-batch `purchasePrice` + point-in-time `costPrice` snapshots only; no weighted-average/FIFO recompute or backfill. |

---

## MODULE 14 — Enterprise

| Feature | Status | Evidence / Notes |
|---|---|---|
| Multiple branches | **FULLY** | End-to-end: creation, RBAC branch isolation, owner branch-switching, per-branch stock/analytics, plan-gated branch count. |
| Warehouses | **FULLY** | First-class branch type w/ branch-scoped batches + rack locations + inter-branch transfers. (Type is a classification label — no warehouse-specific logic.) |
| Headquarters | **PARTIAL** | A real company→branch hierarchy exists (Business = implicit head office; Owner/Super Admin operate across all branches). No explicit "HQ" branch type or HQ-level consolidated controls distinct from an Owner session. |
| Multiple units (UOM/pack conversions) | **PARTIAL** | Data model + tested `convertPackagingUnits()` + global-catalog conversions + AI-import inference. But the converter is called *only from its test* — every transaction uses the single base unit; no tenant UI; no multi-unit selection at sale/purchase. |
| Multiple currencies | **MISSING** | No currency/baseCurrency/exchangeRate field anywhere; ₹ and `en-IN` hardcoded. Single implicit INR throughout. |

---

## MODULE 15 — Administration

| Feature | Status | Evidence / Notes |
|---|---|---|
| Payroll | **PARTIAL** | Full attendance→leave→commission→payroll-run engine (RBAC + feature-gated + tenant-scoped), results shown in a table. **No payslip PDF**, no statutory components (PF/ESI/TDS), no disbursement step. |
| Audit trails | **PARTIAL** | Authentication-event audit (login/logout/failed/password-reset) + two module-specific logs (AI bill import, feature-config versioning). No system-wide data-change audit (who/when/before-after) over medicines/invoices/stock/pricing/users, no query API or admin UI. |
| Transaction locking | **MISSING** | No period/date lock or freeze. Only *implicit* immutability (invoices/journals can't be edited, only cancelled/reversed) + idempotent writes. No lock-aware write validation. |
| Accountant access across companies | **MISSING** | Single `businessId` per user + JWT; ACCOUNTANT role is company-scoped. Only branch-switching exists, not company-switching. No multi-company membership or consolidated cross-company views. |

---

## MODULE 16 — Platform

| Feature | Status | Evidence / Notes |
|---|---|---|
| API integrations | **PARTIAL** | Complete sync-orchestration framework (CDM mapping, SHA-256 change detection, policies, conflict resolution, logs) + working **File-Drop** spreadsheet import/migration from Marg/MargBooks/Tally/Busy/Vyapar. Live API-native + Local-Agent connectors are explicit stubs (`implemented:false`); outbound/two-way push not implemented (inbound-only). |
| Multilingual support | **MISSING** | No i18n dependency or framework; all UI strings hardcoded English; `en-IN` hardcoded. No language switcher or locale-aware backend. |
| Financial-year closing & rollover | **MISSING** | A perpetual ledger computes balances across all history, but there is **no** fiscal-year entity, year-end closing entries (P&L→retained earnings), opening-balance carry-forward, period lock, or FY filter. (`reports.service.ts:136` explicitly notes "no period-close/rollover step".) |

---

*End of audit. Companion documents: `PHARMACORE_FEATURE_COMPARISON.md`, `PHARMACORE_PENDING_FEATURES.md`, `PHARMACORE_MODULE_COMPLETION.md`, `PHARMACORE_IMPLEMENTATION_ROADMAP.md`, `PHARMACORE_COMPETITIVE_ADVANTAGES.md`.*
