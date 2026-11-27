# PharmaCore — UI & Responsiveness Bug List

**Date:** 2026-11-27 · **Scope:** All feature pages + shared UI/layout · **Status:** **All patterns A–E fixed ✅** (2026-11-27, verified live at mobile / tablet / desktop). Nothing committed yet.

> **Follow-up fixes (2026-11-28):** (1) Shared `DataTable` row-hover no longer hides text — was `dark:hover:bg-(--card)`, now the app's class-based `hover:bg-slate-50`. (2) **Root cause:** the app's `dark:` variants were *media-based* (OS `prefers-color-scheme`) while the theme is the `.dark` **class**, so `dark:*` utilities misfired (dark-on-dark) in light mode whenever the OS was dark — hitting all tables and the Plans/Checkout cards. Added `@custom-variant dark (&:where(.dark, .dark *));` in `index.css` so every `dark:` variant follows the app theme. Verified live in light, dark-OS-emulated, and app-dark modes.

**Method:** Live visual check (phone 375 / tablet 768 / desktop 1440) on the public + logged-in pages I could reach, plus a code audit of every feature page and the shared components.

---

## Overall verdict

The app is **genuinely well-built and mostly responsive.** The shared `DataTable` has a proper mobile card layout, drawers/modals go full-width on phones, dark mode is thorough, almost every table is wrapped in `overflow-x-auto`, and most form grids already use a `grid-cols-1` mobile base. So this is **not** a "rewrite the UI" list — it's a set of **repeating small deviations** from the app's own good patterns.

Findings group into **5 patterns**. Fixing each pattern once (search-and-replace style) clears most of the list.

| Severity | Count | Meaning |
|----------|-------|---------|
| 🔴 High | 2 | Content clipped / unreachable on mobile |
| 🟠 Medium | ~14 | Cramped, overflowing, or colors silently not applying |
| 🟡 Low | ~20 | Minor polish / stacks awkwardly but usable |

---

## Pattern A — Drawer/modal tables use `overflow-hidden` → columns clip on mobile · ✅ FIXED
These raw tables live inside drawers/modals (full width ≈375px on a phone) but their wrapper is `overflow-hidden` instead of the app's standard `overflow-x-auto`, so the right-hand columns get **cut off with no way to scroll**. **Fix:** change the wrapper `overflow-hidden` → `overflow-x-auto`.

| Sev | File:line | What |
|-----|-----------|------|
| 🔴 | `src/features/invoice/pages/InvoiceDetailDrawer.tsx:196` | Invoice items table (6–7 cols incl. a **Return Qty input**) clips — confirmed |
| 🟠 | `src/features/customer/pages/CustomerDetailDrawer.tsx:242` | Sales tab (6-col) table clips |
| 🟠 | `src/features/customer/pages/CustomerDetailDrawer.tsx:384` | Ledger tab (5-col); also `whitespace-nowrap` headers force width |
| 🟠 | `src/features/purchase-order/pages/PODetailDrawer.tsx:84` | PO line-items (5-col), Receive column clips |
| 🟠 | `src/features/purchase-order/pages/PurchaseOrderFormDrawer.tsx:138` | PO form line-items (fixed `w-20`/`w-24` cells) clip |
| 🟡 | `src/features/customer/pages/CustomerDetailDrawer.tsx:349` | Payments tab (4-col) |
| 🟡 | `src/features/customer/pages/CustomerDetailDrawer.tsx:466` | Rewards tab (4-col); name+phone cell also untruncated |
| 🟡 | `src/features/stock-transfer/pages/StockTransferFormDrawer.tsx:141` | Transfer line-items (5-col) |
| 🟡 | `src/features/rfq/pages/RFQDetailDrawer.tsx:275` | Record-response quote table |
| 🟡 | `src/features/rfq/pages/RFQFormDrawer.tsx:116` | RFQ line-items table |

---

## Pattern B — Tab strips / action rows don't wrap or scroll → overflow on narrow screens · ✅ FIXED
A horizontal row of tabs/buttons with **no `flex-wrap` and no `overflow-x-auto`**. On a phone (or inside a drawer) the row is wider than the screen and the right items get pushed off. **Fix:** add `overflow-x-auto` + `whitespace-nowrap` (for tabs) or `flex-wrap` (for action rows). The app already does this correctly in CRM, Reports, HR, Compliance tabs.

| Sev | File:line | What |
|-----|-----------|------|
| 🔴 | `src/features/supplier/pages/SupplierDetailDrawer.tsx:136` | **6 tabs** (Overview…Portal) in a drawer; Bank/Portal overflow — confirmed |
| 🟠 | `src/features/supplier-portal/pages/SupplierPortalDashboard.tsx:73` | 3-tab bar overflows 375px |
| 🟠 | `src/features/supplier-portal/pages/SupplierPortalDashboard.tsx:53` | Header: logo+email vs balance+Logout, no truncate/wrap |
| 🟠 | `src/features/supplier/pages/SupplierPortalTab.tsx:75` | Header actions (Badge + Reset Password + Deactivate) no wrap |
| 🟠 | `src/features/online-store/pages/OnlineStoreAndSFA.tsx:123` | 3-tab bar (Orders/Field Visits/SFA) overflows |
| 🟠 | `src/features/settings/business-setting/tabs/InvoiceTemplates.tsx:86` | Category filter pills (4 wide) overflow |
| 🟠 | `src/features/purchase-order/components/BillImportModal.tsx:470` | Long totals row (one ~600px label) no wrap |
| 🟠 | `src/features/rfq/pages/RFQDetailDrawer.tsx:169` | Supplier row: buttons + notes line, no wrap/truncate |
| 🟡 | `src/features/supplier/pages/Suppliers.tsx:113` | 3-tab strip, borderline on smallest phones |
| 🟡 | `src/features/doctor/pages/DoctorsAndPrescriptions.tsx:181` | 3-tab strip, no wrap |
| 🟡 | `src/features/asset/pages/AssetsAndColdChain.tsx:117` | 3-tab strip, no wrap |
| 🟡 | `src/features/medicine/pages/BatchesDrawer.tsx:160` | `justify-end` toolbar (3 buttons) no wrap in a narrow drawer |

---

## Pattern C — Fixed `grid-cols-N` with no `grid-cols-1` base → form fields never stack on phones · ✅ FIXED
Form/stat grids hardcode e.g. `grid grid-cols-3` with no mobile base, so on a phone the fields stay side-by-side (~90–105px each) and labels/values wrap or clip. The app's own standard (e.g. `BranchFormDrawer`, `SchemeFormDrawer`) is `grid-cols-1 sm:grid-cols-N`. **Fix:** prepend `grid-cols-1 sm:` to each.

**Higher impact (3–4 cols with long content — dates, currency, long IDs/selects):**

| Sev | File:line | What |
|-----|-----------|------|
| 🟠 | `src/features/customer/pages/CustomerDetailDrawer.tsx:106` | `grid-cols-4` header stats — currency values clip |
| 🟠 | `src/features/customer/pages/CustomerDetailDrawer.tsx:319` | `grid-cols-3` record-payment — mode select clips |
| 🟠 | `src/features/customer/pages/CustomerFormDrawer.tsx:264` | `grid-cols-3` GSTIN/PAN/Aadhaar |
| 🟠 | `src/features/customer/pages/CustomerFormDrawer.tsx:317` | `grid-cols-3` City/State/Pin |
| 🟠 | `src/features/hr/pages/HRAndPayroll.tsx:236` | `grid-cols-3` Date/Start/End time pickers |
| 🟠 | `src/features/hr/pages/HRAndPayroll.tsx:280` | `grid-cols-3` From/To date + Days |
| 🟠 | `src/features/medicine/pages/BatchesDrawer.tsx:221` | `grid-cols-3` Qty/Purchase Price/MRP |
| 🟠 | `src/features/integration/pages/ConnectionDetailDrawer.tsx:36` | 4-track grid, long select text ("Inbound (external → …)") crams |

**Lower impact (2 cols or short content):**

| Sev | File:line | What |
|-----|-----------|------|
| 🟡 | `src/features/customer/pages/CustomerFormDrawer.tsx:172,195,213,302` | `grid-cols-2` field pairs |
| 🟡 | `src/features/customer/pages/CustomerDetailDrawer.tsx:446` | `grid-cols-3` rewards stats |
| 🟡 | `src/features/medicine/pages/MedicineFormDrawer.tsx:126,135,150,175,194,203,236` | `grid-cols-2` field pairs |
| 🟡 | `src/features/medicine/pages/BatchesDrawer.tsx:204` | `grid-cols-2` Batch No / Expiry |
| 🟡 | `src/features/medicine/components/BarcodeLabelModal.tsx:145,170` | `grid-cols-3` segmented buttons / paper sizes |
| 🟡 | `src/features/doctor/pages/DoctorFormDrawer.tsx:60` | `grid-cols-2` Registration/Specialty |
| 🟡 | `src/features/user/pages/UserFormDrawer.tsx:91,96,121` | `grid-cols-2` name/email, phone/pass, salary fields |
| 🟡 | `src/features/hr/pages/HRAndPayroll.tsx:222` | `grid-cols-2` Employee/Branch selects |
| 🟡 | `src/features/cash-register/pages/CashRegisters.tsx:330` | `grid-cols-3` cash-denomination inputs |
| 🟡 | `src/features/insurance/pages/SubmitClaimDrawer.tsx:134` | `grid-cols-2` Insurer/TPA |
| 🟡 | `src/features/ai-assistant/pages/AiAssistant.tsx:685` | `grid-cols-4` forecast cells |

---

## Pattern D — Low-contrast text & non-existent color classes · ✅ FIXED
| Sev | File:line | What |
|-----|-----------|------|
| 🟠 | `src/features/plans/pages/PlansPage.tsx:136,156,172,174,181,211` | Uses `slate-350 / slate-650 / slate-850` — **these shades don't exist in Tailwind v4**, so the intended text/row/hover colors **silently don't apply** |
| 🟡 | `src/features/online-store/pages/OnlineStoreAndSFA.tsx:97` | `text-slate-300` "— pickup —" on white (~1.5:1) — effectively invisible |
| 🟡 | `src/features/plans/pages/PlansPage.tsx:196` | `text-slate-300` "—" marker on white (~1.6:1) |
| 🟡 | `src/features/rfq/pages/RFQDetailDrawer.tsx:143` | `text-slate-300` empty-quote "—" on white |

---

## Pattern E — Systemic / layout / one-offs · ✅ FIXED
*Tablet fix applied: raised the `DataTable` card breakpoint from `sm` (640px) to `lg` (1024px), so list pages show cards up to 1024px and the full table only at ≥1024px. PlansPage root got `overflow-x-clip`; Modal footer got `flex-wrap`.*
| Sev | Where | What |
|-----|-------|------|
| 🟠 | **Shared `DataTable` + sidebar** | **Tablet/small-laptop band (~768–1024px):** the sidebar (216px) stays open while list tables only switch to card mode **below 640px** — so wide tables (Medicines, etc.) scroll horizontally and the right columns, **including the row-actions ⋮ menu, are hidden until you scroll.** Verified live at 768px. Fix options: raise the card breakpoint to `lg`/`xl`, auto-collapse the sidebar on tablet, or mark low-priority columns `hideOnMobile`. |
| 🟡 | `src/features/plans/pages/PlansPage.tsx:61-62` | Decorative absolute blur orbs (`w-full max-w-[600px]`, `w-[250px] right-10`) can bleed past the viewport → horizontal page scroll on mobile (no global `overflow-x:hidden`) |
| 🟡 | `src/shared/ui/Modal.tsx:23` | Modal footer `justify-end gap-2` has **no `flex-wrap`** (the Drawer footer does) → multiple/long footer buttons can overflow a narrow modal |

---

## Notes / to verify live (behind login, data-dependent)
- **POS cart line-items** (`/billing`): the in-cart 5-column row (Medicine/Qty/Disc%/Rate/Line Total) is tight at 375px — worth checking with several real items added.
- **Invoices list** briefly shows "No results" + pagination under the skeleton rows during slow loads (remote backend) — likely just a loading-state ordering nit.
- **Dashboard** "Today's Sales/Profit/Pending Dues" show a "—" where the value goes at zero — looks intentional (zero state), not flagged as a bug.

---

### How I'd suggest tackling it (when you're ready)
1. Patterns **A** and **B** first — they're the only ones that actually **hide content** on mobile, and both are mechanical fixes.
2. Pattern **D**'s PlansPage color classes (quick, and colors are currently just not rendering).
3. Pattern **C** — bulk `grid-cols-1 sm:` prefix pass.
4. Pattern **E** tablet behavior — one shared decision in `DataTable`/shell, biggest reach.
