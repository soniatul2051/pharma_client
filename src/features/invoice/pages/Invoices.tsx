import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import {
  Plus,
  Upload,
  Eye,
  CreditCard,
  Ban,
  FileSpreadsheet,
  FileText,
  FileType,
  FilterX,
  Share2,
  MessageCircle,
  Hash,
} from "lucide-react";
import { SearchInput } from "@/shared/ui/SearchInput";
import { DataTable, type Column } from "@/shared/ui/DataTable";
import { Button } from "@/shared/ui/Button";
import { ExportMenu, downloadBlob } from "@/shared/ui/ExportMenu";
import { Select } from "@/shared/ui/Field";
import { StatusBadge } from "@/shared/ui/Badge";
import { RowActionsMenu } from "@/shared/ui/RowActionsMenu";
import { useSessionStore, useIsFeatureEnabled } from "@/features/auth/store/sessionStore";
import { InvoiceStatus, Role, type Invoice } from "@/shared/types";
import { usePersistedPageSize } from '@/shared/lib/usePersistedPageSize';
import * as invoiceApi from "../api/invoice.api";
import type { InvoiceExportFormat } from "../api/invoice.api";
import { InvoiceDetailDrawer } from "./InvoiceDetailDrawer";
import { CancelInvoiceModal } from "../components/CancelInvoiceModal";
import { CollectInvoicePaymentModal } from "../components/CollectInvoicePaymentModal";
import { InvoiceBulkImportModal } from "../components/InvoiceBulkImportModal";
import { ShareInvoiceModal } from "../components/ShareInvoiceModal";
import { InvoiceNumberingModal } from "../components/InvoiceNumberingModal";
import { buildWhatsAppInvoiceMessage, openWhatsAppShare } from "../lib/shareInvoice";
import { toast } from "@/shared/stores/toastStore";
import { apiErrorMessage } from "@/shared/lib/apiClient";

const currency = (n: number) =>
  `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

const formatLocalDate = (date: Date) => {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, "0");
  const d = `${date.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const DATE_PRESETS = [
  "all",
  "today",
  "yesterday",
  "lastweek",
  "lastmonth",
  "custom",
] as const;
type DatePreset = (typeof DATE_PRESETS)[number];

const EXPORT_FORMATS: {
  format: InvoiceExportFormat;
  label: string;
  icon: typeof FileSpreadsheet;
}[] = [
  { format: "excel", label: "Excel", icon: FileSpreadsheet },
  { format: "csv", label: "CSV", icon: FileText },
  { format: "pdf", label: "PDF", icon: FileType },
];

export const Invoices: React.FC = () => {
  const activeBranchId = useSessionStore((s) => s.activeBranchId);
  const business = useSessionStore((s) => s.business);
  const currentUser = useSessionStore((s) => s.currentUser);
  const sharingEnabled = useIsFeatureEnabled('digital_invoice_sharing');
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = usePersistedPageSize('invoices');
  // Seeded from ?q= so a global-search hit lands on the record rather than
  // an unfiltered list — this app has no detail routes, only list pages.
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("q") ?? "");
  const [status, setStatus] = useState<string>("all");
  const [datePreset, setDatePreset] = useState<DatePreset>("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [detail, setDetail] = useState<Invoice | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Invoice | null>(null);
  const [collectTarget, setCollectTarget] = useState<Invoice | null>(null);
  const [shareTarget, setShareTarget] = useState<Invoice | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [numberingOpen, setNumberingOpen] = useState(false);

  const handleDatePreset = (preset: DatePreset) => {
    setPage(1);
    setDatePreset(preset);
    const today = new Date();
    switch (preset) {
      case "all":
        setFromDate("");
        setToDate("");
        break;
      case "today":
        setFromDate(formatLocalDate(today));
        setToDate(formatLocalDate(today));
        break;
      case "yesterday": {
        const d = new Date(today);
        d.setDate(today.getDate() - 1);
        setFromDate(formatLocalDate(d));
        setToDate(formatLocalDate(d));
        break;
      }
      case "lastweek": {
        const dow = (today.getDay() + 6) % 7;
        const monThis = new Date(today);
        monThis.setDate(today.getDate() - dow);
        const monLast = new Date(monThis);
        monLast.setDate(monThis.getDate() - 7);
        const sunLast = new Date(monThis);
        sunLast.setDate(monThis.getDate() - 1);
        setFromDate(formatLocalDate(monLast));
        setToDate(formatLocalDate(sunLast));
        break;
      }
      case "lastmonth": {
        const start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        const end = new Date(today.getFullYear(), today.getMonth(), 0);
        setFromDate(formatLocalDate(start));
        setToDate(formatLocalDate(end));
        break;
      }
      case "custom":
        break;
    }
  };

  // Any filter narrowing the list — drives the Clear button below.
  const isFiltered = search !== "" || status !== "all" || datePreset !== "all";
  const canManageNumbering = !!currentUser && ([Role.OWNER, Role.SUPER_ADMIN, Role.ADMIN] as Role[]).includes(currentUser.role);

  const resetFilters = () => {
    setSearch("");
    setStatus("all");
    setDatePreset("all");
    setFromDate("");
    setToDate("");
    setPage(1);
  };

  const queryParams = {
    branchId: activeBranchId ?? undefined,
    status: status !== "all" ? status : undefined,
    search: search || undefined,
    from: fromDate || undefined,
    to: toDate || undefined,
  };

  const { data, isLoading } = useQuery({
    // pageSize is part of the key — changing rows-per-page must refetch, not
    // re-slice a cached page of a different size.
    queryKey: ["invoices", queryParams, page, pageSize],
    queryFn: () =>
      invoiceApi.listInvoices({ ...queryParams, page, limit: pageSize }),
  });

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["invoices"] });

  const handleExport = async (format: InvoiceExportFormat) => {
    const blob = await invoiceApi.exportInvoices(queryParams, format);
    downloadBlob(blob, `invoices.${format === "excel" ? "xlsx" : format}`);
  };

  const columns: Column<Invoice>[] = [
    {
      key: "invNo",
      header: "Invoice",
      render: (i) => (
        <div>
          <div className="font-semibold text-slate-800">{i.invNo}</div>
          <div className="text-[11px] text-slate-400">
            {new Date(i.createdAt).toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })}
          </div>
        </div>
      ),
    },
    {
      key: "customer",
      header: "Customer",
      render: (i) => (
        <div>
          <div className="text-sm font-semibold text-slate-700">
            {typeof i.customerId === "object" && i.customerId
              ? i.customerId.name
              : "Walk-in"}
          </div>
          {typeof i.customerId === "object" && i.customerId?.phone && (
            <div className="text-[11px] text-slate-400">
              {i.customerId.phone}
            </div>
          )}
        </div>
      ),
    },
    { key: "items", header: "Items", render: (i) => i.items.length },
    {
      key: "total",
      header: "Grand Total",
      render: (i) => currency(i.grandTotal),
    },
    { key: "paid", header: "Paid", render: (i) => currency(i.paidAmount) },
    {
      key: "due",
      header: "Due",
      render: (i) =>
        i.dueAmount > 0 ? (
          <span className="text-rose-600 font-semibold">
            {currency(i.dueAmount)}
          </span>
        ) : (
          "—"
        ),
    },
    {
      key: "status",
      header: "Status",
      render: (i) => <StatusBadge status={i.status} />,
    },
    {
      key: "actions",
      header: "Action",
      render: (i) => (
        <div
          className="flex items-center gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => setDetail(i)}
            title="View"
            className="p-1.5 rounded-md border transition hover:opacity-85"
            style={{
              background: "var(--surface)",
              borderColor: "var(--border)",
              color: "var(--body)",
            }}
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
          <RowActionsMenu
            actions={[
              ...(i.status !== "draft"
                ? [
                    {
                      label: "Send Bill on WhatsApp",
                      icon: <MessageCircle className="w-3.5 h-3.5" />,
                      onClick: async () => {
                        try {
                          const cust = typeof i.customerId === "object" ? i.customerId : null;
                          let shareUrl: string | undefined;
                          let persisted = i;
                          if (sharingEnabled) {
                            try {
                              const share = await invoiceApi.createInvoiceShare(i._id);
                              shareUrl = share.shareUrl;
                              persisted = {
                                ...i,
                                invNo: share.invoice.invNo ?? i.invNo,
                                createdAt: share.invoice.createdAt ?? i.createdAt,
                                grandTotal: share.invoice.grandTotal ?? i.grandTotal,
                                paidAmount: share.invoice.paidAmount ?? i.paidAmount,
                                dueAmount: share.invoice.dueAmount ?? i.dueAmount,
                                status: share.invoice.status ?? i.status,
                              };
                            } catch (shareErr) {
                              toast.error(apiErrorMessage(shareErr, "Could not generate invoice link — make sure the latest backend is deployed."));
                              persisted = await invoiceApi.getInvoice(i._id);
                            }
                          } else {
                            persisted = await invoiceApi.getInvoice(i._id);
                          }
                          const message = buildWhatsAppInvoiceMessage({
                            invoice: persisted,
                            customerName: cust?.name,
                            pharmacyName: business?.businessName,
                            shareUrl,
                          });
                          openWhatsAppShare({ phone: cust?.phone, message });
                        } catch (err) {
                          toast.error(apiErrorMessage(err, "Could not prepare WhatsApp bill."));
                        }
                      },
                    },
                  ]
                : []),
              ...(sharingEnabled && i.status !== "draft"
                ? [
                    {
                      label: "Share Invoice",
                      icon: <Share2 className="w-3.5 h-3.5" />,
                      onClick: () => setShareTarget(i),
                    },
                  ]
                : []),
              ...(i.dueAmount > 0 && i.status !== "cancelled"
                ? [
                    {
                      label: "Collect Payment",
                      icon: <CreditCard className="w-3.5 h-3.5" />,
                      onClick: () => setCollectTarget(i),
                      variant: "success" as const,
                    },
                  ]
                : []),
              ...(i.status !== "cancelled" && i.status !== "draft"
                ? [
                    {
                      label: "Cancel Invoice",
                      icon: <Ban className="w-3.5 h-3.5" />,
                      onClick: () => setCancelTarget(i),
                      variant: "danger" as const,
                    },
                  ]
                : []),
            ]}
          />
        </div>
      ),
    },
  ];

  return (
    // Fills the viewport instead of growing past it: the header stays put and
    // the table body scrolls internally, so the page itself never scrolls.
    <div className="h-full flex flex-col gap-5 min-h-0">

      <DataTable
        // flex-1 + min-h-0 is what bounds the card; DataTable turns any
        // className into scroll mode — sticky header, internally scrolling body.
        className="flex-1 min-h-0"
        columns={columns}
        data={data?.docs ?? []}
        rowKey={(i) => i._id}
        loading={isLoading}
        emptyTitle="No invoices yet"
        emptyMessage="Completed sales from Billing (POS) will show up here."
        onRowClick={(i) => setDetail(i)}
        // Filters live in the table's own toolbar rather than floating above
        // it, so the controls sit inside the card they act on.
        toolbar={
          // Left: what narrows the list. Right: what acts on it. justify-between
          // needs exactly two children to split — the actions had ended up
          // nested inside the left group, so nothing was right-aligned.
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 lg:gap-3 w-full">
            <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto lg:flex-1 min-w-0">
              {/* Bounded rather than flex-1: letting the search grow pushed the
                  filters out to the far edge, away from the box they refine. */}
              <div className="w-full sm:w-72 sm:shrink-0">
                <SearchInput
                  value={search}
                  onChange={(v) => {
                    setSearch(v);
                    setPage(1);
                  }}
                  placeholder="Search by invoice no, customer name or phone…"
                />
              </div>

              <Select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
                className="flex-1 sm:flex-initial min-w-[120px] sm:w-auto"
              >
                <option value="all">All Status</option>
                {Object.values(InvoiceStatus).map((s) => (
                  <option key={s} value={s}>
                    {s.charAt(0).toUpperCase() + s.slice(1)}
                  </option>
                ))}
              </Select>

              <Select
                value={datePreset}
                onChange={(e) => handleDatePreset(e.target.value as DatePreset)}
                className="flex-1 sm:flex-initial min-w-[120px] sm:w-auto"
              >
                <option value="all">All Dates</option>
                <option value="today">Today</option>
                <option value="yesterday">Yesterday</option>
                <option value="lastweek">Last Week</option>
                <option value="lastmonth">Last Month</option>
                <option value="custom">Custom Range</option>
              </Select>

              {datePreset === "custom" && (
                <>
                  <input
                    type="date"
                    value={fromDate}
                    max={toDate || formatLocalDate(new Date())}
                    onChange={(e) => {
                      setFromDate(e.target.value);
                      setPage(1);
                    }}
                    className="flex-1 sm:flex-initial min-w-[130px] rounded-xl border px-3 py-2 text-sm"
                    style={{
                      background: "var(--subtle)",
                      borderColor: "var(--border)",
                      color: "var(--body)",
                    }}
                  />
                  <input
                    type="date"
                    value={toDate}
                    min={fromDate || undefined}
                    max={formatLocalDate(new Date())}
                    onChange={(e) => {
                      setToDate(e.target.value);
                      setPage(1);
                    }}
                    className="flex-1 sm:flex-initial min-w-[130px] rounded-xl border px-3 py-2 text-sm"
                    style={{
                      background: "var(--subtle)",
                      borderColor: "var(--border)",
                      color: "var(--body)",
                    }}
                  />
                </>
              )}

              {isFiltered && (
                <Button
                  variant="secondary"
                  size="sm"
                  icon={FilterX}
                  onClick={resetFilters}
                  className="shrink-0"
                >
                  Clear
                </Button>
              )}
            </div>

            {/* Import/Export/New Sale used to live on the page header. That got
                commented out with them still inside it, so they were
                unreachable — they belong with the table anyway. */}
            <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto lg:shrink-0 justify-end sm:justify-start lg:justify-end">
              {canManageNumbering && (
                <Button variant="secondary" size="sm" icon={Hash} onClick={() => setNumberingOpen(true)}>
                  Numbering
                </Button>
              )}
              <Button
                variant="secondary"
                size="sm"
                icon={Upload}
                onClick={() => setImportOpen(true)}
              >
                Import
              </Button>
              <ExportMenu formats={EXPORT_FORMATS} onExport={handleExport} />
              <Link to="/billing">
                <Button size="sm" icon={Plus}>
                  New Sale
                </Button>
              </Link>
            </div>
          </div>
        }
        // Built-in footer: passing onPageSizeChange is what surfaces the
        // rows-per-page select, replacing the separate <Pagination /> below.
        totalItems={data?.total ?? 0}
        currentPage={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
      />

      {detail && (
        <InvoiceDetailDrawer
          invoice={detail}
          onClose={() => setDetail(null)}
          onChanged={invalidate}
        />
      )}

      {cancelTarget && (
        <CancelInvoiceModal
          invoice={cancelTarget}
          onClose={() => setCancelTarget(null)}
          onCancelled={() => {
            setCancelTarget(null);
            invalidate();
          }}
        />
      )}

      {collectTarget && (
        <CollectInvoicePaymentModal
          invoice={collectTarget}
          onClose={() => setCollectTarget(null)}
          onCollected={() => {
            setCollectTarget(null);
            invalidate();
          }}
        />
      )}

      {importOpen && activeBranchId && (
        <InvoiceBulkImportModal
          branchId={activeBranchId}
          onClose={() => setImportOpen(false)}
          onImported={() => {
            invalidate();
          }}
        />
      )}
      {shareTarget && (
        <ShareInvoiceModal
          invoice={shareTarget}
          onClose={() => setShareTarget(null)}
        />
      )}

      {numberingOpen && <InvoiceNumberingModal onClose={() => setNumberingOpen(false)} />}
    </div>
  );
};

export default Invoices;
