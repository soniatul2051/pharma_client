# PharmaCore — Competitive Advantages

**Audit date:** 2026-11-29
Features PharmaCore ships that go **beyond** the standard pharmacy-ERP checklist — capabilities most competing products (Marg, Vyapar, Tally-with-pharma, Visual Infosoft) don't offer, offer only as costly add-ons, or do less completely. These are the product's differentiators.

---

## 🚀 Flagship differentiators

### 1. AI bill import (OCR purchase invoice → inventory)
Photograph or upload a supplier bill (image/PDF) → AI extracts line items → catalog matching → human review → one click creates the Purchase Order and receives goods via the same FEFO/GST engine. Includes idempotency, retry with dead-letter, duplicate-invoice detection, unit-conversion confirmation, free-quantity capture, and an import-history audit trail. *Backed by a dedicated Gemini microservice.* **Rare in the segment.**

### 2. Offline-capable POS
Counter billing keeps working with no connectivity: bills queue locally and auto-sync when the connection returns. Critical for Indian retail where power/network drops are common — most web ERPs simply stop.

### 3. Double-entry accounting engine *(backend)*
A true, ledger-correct double-entry system (chart of accounts, balanced journals, trial balance, balance sheet, day/cash book, bank reconciliation) with idempotent auto-posting and a failed-transaction dead-letter replay queue. The *engine-grade* reliability (balanced Dr=Cr enforced, retry + dead-letter) exceeds what bolt-on pharmacy billing tools provide. *(Frontend is the pending piece — see roadmap P0.)*

---

## 🧊 Pharma-specific compliance & safety

### 4. Cold-chain / temperature-excursion tracking
Assets + cold-chain monitoring; a temperature excursion flags the affected batch and the **FEFO engine automatically excludes it from sale/transfer** — the stock is blocked until resolved.

### 5. Product recall / quarantine lifecycle
A full recall state machine (verify → block sale → quarantine → resolve) that marks batches recalled, **auto-blocks them from dispensing**, and notifies staff. Regulatory-grade traceability.

### 6. Narcotics / Schedule H1-X register
Schedule H1 / X / Narcotic drugs capture the required details at the point of billing, with prescription-reference enforcement — built into POS, not an afterthought.

### 7. Expiry-returns with supplier credit-note settlement + compliant disposal
Near-expiry bucketing (30/60/90/180 days), a full supplier-return state machine that settles payables and posts journals, plus compliant disposal with witness/certificate and a write-off journal.

### 8. Drug-interaction & allergy checking at POS
Patient allergy/condition/medication history flags interactions during billing (acknowledgement required). Patient-safety tooling most billing apps omit.

### 9. Prescription management + refill reminders
Rx image/PDF upload linked to invoices, per-customer Rx history, refill-due tracking with automated reminders.

---

## 🏭 Distribution & field operations

### 10. Supplier self-service portal
Suppliers log in to view their orders/invoices/payments and submit invoices, which staff then review/acknowledge/dispute — reduces manual data entry on the purchase side.

### 11. RFQ / supplier quote comparison
Request-for-quote flow with supplier quote comparison for purchasing decisions.

### 12. Sales-force automation (SFA)
Field-rep targets (primary/secondary/POB with incentives), daily call reports, tour plans, sample allocation, field expenses, and rep order capture that fulfills into real invoices.

### 13. Online store + home-delivery management
Order lifecycle (placed → packed → out-for-delivery → delivered) with delivery-partner assignment and fulfillment into real invoices via the shared FEFO/GST engine.

### 14. Self-auditing stock ledger
Every quantity change (sale, return, receipt, write-off, damage, theft, recount, transfer, opening) writes a ledger row with running balances, plus an async reconciliation queue — a tamper-evident movement history.

---

## 🔧 Platform & engineering strengths

### 15. Promotional scheme engine
Buy-X-Get-Y and quantity-slab discounts, per-medicine or per-category, date-ranged, applied identically in POS preview and the server-side bill.

### 16. Loyalty with tiers + referral bonuses
Four-tier loyalty, earn-on-sale, redeem-on-bill, and referral bonuses fired atomically within billing.

### 17. e-invoicing (IRN/QR) — fully built
End-to-end IRN/QR generation (IRP INV-01 JSON builder, GSP POST, dev-mode fallback) with on-invoice IRN badge + QR. Many competitors charge extra or rely on third-party utilities.

### 18. Tally-compatible export
P&L and voucher export as Tally-compatible XML (plus Excel/CSV/PDF) — eases hand-off to existing CA/Tally workflows.

### 19. Global medicine catalog
Central medicine database import to seed/standardize the local catalog (with unit conversions) — faster onboarding than typing every SKU.

### 20. Rich label & invoice tooling
Barcode/QR label designer (A4 multi-up + thermal 40/50/58/80mm + custom) and **13 invoice/print templates** including thermal and wholesale formats.

### 21. Encrypted, offsite, scheduled backups
`mongodump` archives with optional AES-256-GCM encryption, optional Cloudflare R2 offsite upload, retention pruning, and a scheduled nightly job.

### 22. Migration / sync framework
A canonical-data-model sync framework (change detection, direction/ownership policy, conflict detection + resolution, sync logs) with a working spreadsheet File-Drop importer for migrating **from Marg / MargBooks / Tally / Busy / Vyapar** — lowers switching cost for shops leaving a competitor.

### 23. Enterprise-grade multi-tenancy
Strict `businessId` tenant isolation on every query, `branchId` branch isolation, RBAC (`requirePermission`), subscription-plan limits, and a feature-flag registry — SaaS-ready architecture, not a single-shop app.

### 24. Reliability engineering on money paths
Idempotency keys on financial writes, transaction-wrapped invoicing (FEFO + GST + loyalty + ledger in one atomic op), and dead-letter replay for failed journal posts.

---

## How to use this list
- **Sales/marketing:** items 1–9 and 17 are the strongest talking points against Marg/Vyapar for a *pharmacy* buyer (compliance + AI + offline).
- **Switching pitch:** item 22 (migrate from your current ERP) + item 2 (offline) lower the two biggest adoption barriers.
- **Don't lose these:** when implementing the pending roadmap, several advantages share plumbing with pending work (the accounting engine behind P0; the scheme/loyalty engine; the sync framework behind P3 connectors) — preserve them.
