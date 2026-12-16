# PharmaCore — Prioritized Implementation Roadmap

**Audit date:** 2026-11-29
Pending work sequenced for maximum value per unit of effort and risk. Priorities: **P0** (do first — highest ROI) → **P3** (strategic / heavy / low-urgency). Each item shows **Complexity** (Low/Med/High) and **External** dependency (a credential or third-party service the *user* must procure — these gate delivery regardless of code).

> **Guiding principle:** finish what's already 80% built before starting anything new. The accounting/banking backends are done and correct; their missing UIs are the cheapest, highest-value work in the entire backlog.

---

## 🟥 PHASE P0 — "Light up what's already built" (UI over finished backends)

No new business logic, no external services. Pure frontend + thin wiring. This is the recommended **first sprint**.

| Order | Feature | Complexity | External | Why first |
|:--:|---|:--:|:--:|---|
| 1 | **Un-comment Inventory overview nav** (`navigation.ts:75`) | Trivial | none | Page already built; 1-line fix |
| 2 | **Accounting UI: Journals / Day Book** (list + create + view) | Med | none | Makes the double-entry engine usable; `accounting_ui` flag becomes truthful |
| 3 | **Accounting UI: Trial Balance** (page + export) | Low | none | Direct call to existing endpoint |
| 4 | **Accounting UI: Balance Sheet** | Low | none | Direct call to existing endpoint |
| 5 | **Bank Reconciliation UI** (import + auto/manual match) | Med | none | Surfaces a complete reconciliation engine |
| 6 | **Failed-transaction (dead-letter) replay UI** | Low | none | Operational safety for financial posts |
| 7 | **Outstanding payment-reminder trigger** (button → existing endpoint) | Low | (SMS key for delivery) | One binding; backend + cron already exist |
| 8 | **General receipt + payment vouchers** (extend journal engine) | Low-Med | none | Reuses the balanced-journal service |
| 9 | **Opening-balance voucher** | Low | none | Completes day-one usability of accounting |

**Outcome:** Accounting ~33→~75%, Banking ~13→~40%, overall ≈ 62–64%. Builds a reusable `/accounting` feature folder + API client the later GST/FY work will also use.

---

## 🟧 PHASE P1 — Core commercial & compliance gaps (no external credentials)

Genuine new build, but self-contained and high-demand for a pharmacy/distribution business.

| Feature | Module | Complexity | External | Notes |
|---|---|:--:|:--:|---|
| **GST credit notes** (true doc) | Accounting/GST | Med | none | Number + GST reversal breakup + invoice link + print |
| **Debit notes** (true doc) | Accounting/GST | Med | none | Mirror of credit note for purchase side |
| **Contra vouchers** | Accounting | Low | none | Cash↔bank helper over existing journal |
| **Sales quotations** + quote→invoice | Sales | Med | none | Common distribution need |
| **Sales delivery challans** | Sales | Med | none | Reuse `dispatchNote.ts`; add DC numbering |
| **Multiple invoice numbering series** | Customization | Med | none | `sequence` model exists; add route + UI + wiring |
| **Purchase GST capture on GRN** | GST | Med | none | **Unlocks all ITC work** (3B ITC, 2A/2B, GSTR-2) |
| **Reserved inventory** | Inventory | Med | none | `reserved` qty + reserve/release + FEFO availability |
| **Max stock limits + overstock alerts** | Inventory | Low | none | Add `maxStock` field + validation/alert |
| **Backup restore path** | Data Mgmt | Med | none | `mongorestore` endpoint/UI; decrypt helper exists |
| **System-wide audit trail** | Admin | Med | none | Change-capture middleware + query API + admin UI |
| **Transaction / period locking** | Admin | Med | none | Freeze closed periods; lock-aware write validation |
| **Payslip PDF generation** | Admin | Low-Med | none | Payroll engine already computes gross/net |

### P1b — External-credential "activations" (code largely done — user must procure creds)
| Feature | Complexity | External (user provides) |
|---|:--:|---|
| **SMS go-live** | Low | MSG91 account + `SMS_PROVIDER_API_KEY` + DLT sender/template |
| **WhatsApp go-live** | Low-Med | Meta Cloud API key + approved templates |
| **e-invoicing production** | Low | Production GSP credentials (ClearTax/Cygnet/Vayana/NIC) |

> P1b items are near-free in code effort but **blocked until the user obtains the credentials/registrations**. Flag these to the user early so procurement runs in parallel.

---

## 🟨 PHASE P2 — Larger subsystems & external-API builds

| Feature | Module | Complexity | External |
|---|---|:--:|:--:|
| **GSTR-1 filing-ready** (B2B/B2C/HSN/CDNR + GSTN JSON) | GST | High | GSP/GSTN API |
| **GSTR-3B** (with ITC + tax payable) | GST | High | GSP/GSTN API |
| **e-way bill generation** (Part-A/B, NIC) | GST | Med-High | NIC EWB / GSP API |
| **GSTR-2A/2B reconciliation** | GST | High | GSP/GSTN (after purchase-GST capture) |
| **Payment gateway** (collect/refund/webhook) | Banking | Med | Razorpay/Stripe/etc. + keys |
| **Financial-year closing & rollover** | Platform | High | none |
| **Custom report designer** | Reports | High | none |
| **Invoice template designer + server-PDF parity** | Customization | Med | none |
| **Pricing-rules engine** (price lists, segment, margin) | Master Data | High | none |
| **Duplicate master merging** | Data Mgmt | Med | none |
| **Inventory cost recalculation** (weighted-avg/FIFO) | Data Mgmt | High | none |
| **TDS** (deduction + 26Q/16A) | GST | Med | none (optional TRACES) |
| **TCS** (206C + 27EQ) | GST | Med | none (optional TRACES) |
| **PDC register** (cheque lifecycle) | Banking | Med | none |
| **GSTR-9 annual return** | GST | High | GSP/GSTN API |

---

## 🟩 PHASE P3 — Strategic / heavy / lower-urgency

| Feature | Module | Complexity | External |
|---|---|:--:|:--:|
| **Multiple currencies** | Enterprise | High | FX rate feed (if live) |
| **Multilingual (i18n)** | Platform | High | Translation resources |
| **Accountant access across companies** | Admin | High | Possibly platform/identity service |
| **Connected banking** (Account Aggregator) | Banking | High | Setu/Finvu/Yodlee + creds |
| **Live API connectors + two-way sync** (Marg/Tally/Busy/Vyapar) | Platform | High | Each ERP's API + creds + local agent |
| **Customer-facing storefront + courier API** | Communication | High | Courier/logistics API |
| **Pharmanxt integration** | Pharmacy | High | Pharmanxt API spec + creds |
| **HSN→GST master** | Master Data | Med | none |
| **Active UOM conversion in transactions** | Enterprise | Med | none |
| **Manufacturer / Category / Unit masters** | Master Data | Low | none (optional) |
| **Standalone sales orders** (outside SFA gate) | Sales | Med | none |
| **Secondary-sales reconciliation register** | Sales | Med | none |
| **Database repair tooling** | Data Mgmt | Med | none |
| **HQ consolidation controls** | Enterprise | Low | none |

---

## Recommended execution sequence (summary)

1. **Sprint 1 (P0):** Accounting UI suite + bank-reconciliation UI + reminder trigger + inventory-nav fix + receipt/payment/opening vouchers. *Biggest jump in usable completion; zero external deps.*
2. **Procurement in parallel:** ask the user to start SMS (DLT), WhatsApp (Meta), and production GSP credential processes now — they have lead times.
3. **Sprint 2 (P1):** credit/debit notes, contra, quotations, sales challans, numbering series, purchase-GST capture, reserved/max stock, backup restore, audit trail, period locking, payslips.
4. **Sprint 3 (P1b):** flip on SMS / WhatsApp / production e-invoicing as credentials arrive.
5. **P2 onward:** GST filing + e-way bills + payment gateway + FY closing + report designer, then the P3 strategic items by business demand.

## Risk / sequencing notes
- **Purchase-GST capture is a prerequisite** for GSTR-2/2A-2B and proper 3B ITC — schedule it before any ITC feature.
- Build the P0 `/accounting` feature folder + API client **as reusable infrastructure**; FY-closing, GST returns, and vouchers all build on it.
- External-credential items (P1b, most of P2/P3 GST/banking) must not be promised as "done" until the user supplies working credentials — code can be staged behind the existing feature flags and dev-mode fallbacks until then.
- Respect the existing guardrails already in the codebase: `businessId` tenant scoping, `branchId` isolation, RBAC (`requirePermission`), feature flags (`requireFeature`), idempotency, and balanced-journal enforcement.
