# PharmaCore — Module Completion Scorecard

**Audit date:** 2026-11-29
**Scoring rule (delivered/usable):** FULLY = 100%, PARTIAL = 50%, MISSING = 0%, N/A excluded. "Backend-ready, no UI" counts as 50% delivered (the user can't use it yet) — but see the **Backend %** column, which shows how much of the work is *already done on the server*. `mobile/` excluded per scope.

| # | Module | Features | Delivered | Backend | Notes |
|---|---|:--:|:--:|:--:|---|
| 1 | Master Data | 8 | **69%** | 75% | Masters-as-attributes (manufacturer/category/unit) counted PARTIAL |
| 2 | Sales & POS | 8 | **63%** | 70% | Quotations + sales challans are the true gaps |
| 3 | Purchase | 4 | **100%** | 100% | Strongest module; AI bill import stands out |
| 4 | Inventory | 7 | **71%** | 78% | Reserved stock missing; max-level missing |
| 5 | Accounting | 9 | **33%** | **~80%** | ⭐ Engine built & correct — **UI is the gap** |
| 6 | Banking | 4 | **13%** | **~45%** | Reconciliation engine done (no UI); rest needs external APIs |
| 7 | GST & Taxation | 10 | **30%** | 45% | e-invoice done; returns/filing + TDS/TCS pending |
| 8 | CRM | 4 | **88%** | 95% | Only reminder-dispatch UI + SMS config pending |
| 9 | Pharmacy | 2 | **50%** | 55% | Rx fully done; Pharmanxt not built (domain features strong — see advantages) |
| 10 | Communication | 4 | **75%** | 95% | Email live; SMS/WhatsApp coded, awaiting keys |
| 11 | Reports | 6 | **83%** | 90% | Full standard pack; only custom designer missing |
| 12 | Customization | 4 | **63%** | 70% | Template *picker* not *designer*; single numbering series |
| 13 | Data Management | 5 | **25%** | 55% | Backup done (no restore); repair/merge/cost-recalc missing |
| 14 | Enterprise | 5 | **60%** | 65% | Branches/warehouses strong; no multi-currency |
| 15 | Administration | 4 | **25%** | 45% | Payroll engine + auth audit done; locking + cross-company missing |
| 16 | Platform | 3 | **17%** | 35% | File-drop sync works; no i18n, no FY close |

## Overall

- **Delivered completion (weighted by feature count): ≈ 54%**  *(4,675 / 8,700 points across 87 audited features)*
- **Simple module average: ≈ 54%**

## The important nuance

The headline 54% understates how close several modules are, because **Accounting and Banking carry finished, correct backends with no frontend**:

- Lighting up the **🔌 backend-ready** items (Accounting journals/TB/balance-sheet UI, bank-reconciliation UI, dead-letter replay UI, payment-reminder trigger) requires **no new business logic and no external services** — only client code against contracts that already exist and are tested.
- Doing just that moves **Accounting ~33% → ~75%**, **Banking ~13% → ~40%**, **CRM ~88% → ~95%**, and lifts **overall delivered completion to ≈ 62–64%** — the single most efficient increment available.

## Strength map (at a glance)

```
Strong (≥75%):   Purchase ██████████ 100
                 CRM      █████████  88
                 Reports  ████████   83
                 Comms    ███████½   75
                 Inventory███████    71

Mid (50–69%):    Master   ██████▉    69
                 Enterprise██████     60
                 Sales/POS ██████▎    63
                 Customiz. ██████▎    63
                 Pharmacy  █████      50

Weak (<50%) —    Accounting███▎      33  (backend ~80% — UI only)
mostly UI or     GST        ███        30
external deps:   Data Mgmt  ██½        25
                 Admin      ██½        25
                 Banking    █▎         13  (recon done; rest = external APIs)
                 Platform   █▋         17
```
