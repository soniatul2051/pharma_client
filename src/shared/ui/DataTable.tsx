import React, { useMemo, useState } from 'react';
import { ArrowUp, ArrowDown, ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { EmptyState } from './EmptyState';

export interface Column<T> {
  key: string;
  header: string;
  /** Omit for a plain column — the cell falls back to String(row[key] ?? ''). */
  render?: (row: T, index: number) => React.ReactNode;
  className?: string;
  headerClassName?: string;
  /** Enables the clickable sort arrow in the header for this column. */
  sortable?: boolean;
  align?: 'left' | 'right' | 'center';
  width?: number | string;
  /** Drop this column from the stacked mobile cards (noise on a narrow screen). */
  hideOnMobile?: boolean;
}

/** Selectable rows-per-page values. Exported so usePersistedPageSize can
 *  validate a stored preference against the same list the select renders. */
export const PAGE_SIZE_OPTIONS = [10, 15, 20, 30, 50, 100];

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  /** A field name, a function, or omitted entirely to key rows by index. */
  rowKey?: keyof T | ((row: T, index: number) => string);
  loading?: boolean;
  emptyTitle?: string;
  emptyMessage?: string;
  onRowClick?: (row: T) => void;
  /** Opt-in checkbox selection + bulk-action banner. */
  selectable?: boolean;
  onSelectionChange?: (rows: T[]) => void;
  /** Rendered above the header row — search box, filters, action buttons. */
  toolbar?: React.ReactNode;
  /** Opt-in built-in pagination footer. Only rendered when onPageChange is passed —
   *  omit it to keep placing a separate <Pagination /> below the table like before. */
  totalItems?: number;
  currentPage?: number;
  pageSize?: number;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  /** Give the card a fixed height (e.g. "h-[calc(100vh-220px)]") to make the
   *  header sticky and the body scroll internally instead of the page. */
  className?: string;
  /** Below `sm`, render each row as a stacked label/value card instead of a
   *  horizontally-scrolling table. Pass false to keep the table on mobile. */
  mobileCards?: boolean;
}

const SKELETON_ROWS = 6;
const SKEL_WIDTHS = ['72%', '54%', '85%', '60%', '76%', '45%'];

/** Generic list table shared across every feature — rounded-2xl card with a
 *  slate-50 header row, matching the rest of the design system's cards.
 *  Sorting, checkbox selection, a toolbar slot and built-in pagination are
 *  all opt-in additions on top of the original render(row) / rowKey(row) API,
 *  so existing call sites keep working unchanged. */
export function DataTable<T>({
  columns,
  data,
  rowKey,
  loading,
  emptyTitle = 'Nothing here yet',
  emptyMessage = 'No records match the current filters.',
  onRowClick,
  selectable = false,
  onSelectionChange,
  toolbar,
  totalItems,
  currentPage = 1,
  pageSize = 20,
  onPageChange,
  onPageSizeChange,
  className,
  mobileCards = true,
}: DataTableProps<T>) {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [selected, setSelected] = useState<Set<string>>(new Set());

  /** Row identity: function, field name, or positional index as a last resort. */
  const getRowKey = (row: T, index: number): string => {
    if (typeof rowKey === 'function') return rowKey(row, index);
    if (rowKey) return String((row as Record<string, unknown>)[rowKey as string] ?? index);
    return String(index);
  };

  /** Plain columns don't need a render function — read the key off the row. */
  const renderCell = (col: Column<T>, row: T, index: number): React.ReactNode =>
    col.render ? col.render(row, index) : String((row as Record<string, unknown>)[col.key] ?? '');

  const sortedData = useMemo(() => {
    if (!sortKey || !data.length) return data;
    return [...data].sort((a, b) => {
      const av = (a as Record<string, unknown>)[sortKey];
      const bv = (b as Record<string, unknown>)[sortKey];
      if (av == null) return 1;
      if (bv == null) return -1;
      const cmp = av < bv ? -1 : av > bv ? 1 : 0;
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [data, sortKey, sortDir]);

  const handleSort = (key: string) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortKey(key); setSortDir('asc'); }
  };

  const rowKeys = sortedData.map(getRowKey);
  const allSelected = rowKeys.length > 0 && rowKeys.every((k) => selected.has(k));
  const someSelected = rowKeys.some((k) => selected.has(k));

  const toggleAll = () => {
    const next = new Set<string>(allSelected ? [] : rowKeys);
    setSelected(next);
    onSelectionChange?.(sortedData.filter((_, i) => next.has(rowKeys[i])));
  };

  const toggleRow = (key: string) => {
    const next = new Set(selected);
    if (next.has(key)) next.delete(key); else next.add(key);
    setSelected(next);
    onSelectionChange?.(sortedData.filter((_, i) => next.has(rowKeys[i])));
  };

  const colCount = columns.length + (selectable ? 1 : 0);
  const effectiveTotal = totalItems ?? sortedData.length;
  const totalPages = Math.max(1, Math.ceil(effectiveTotal / pageSize));
  const showPagination = !!onPageChange;
  const scrollable = !!className;
  const mobileColumns = columns.filter((c) => !c.hideOnMobile);

  const alignClass = (align?: Column<T>['align']) =>
    align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left';

  return (
    <div
      className={`bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden ${
        scrollable ? `flex flex-col ${className}` : ''
      }`}
    >
      {toolbar && (
        <div className="flex items-center gap-3 flex-wrap px-4 py-3 border-b border-slate-100 shrink-0">
          {toolbar}
        </div>
      )}

      {selectable && selected.size > 0 && (
        <div className="flex items-center gap-3 px-4 py-2 bg-indigo-50 border-b border-indigo-100 shrink-0">
          <span className="text-xs font-semibold text-indigo-700">{selected.size} selected</span>
          <button
            type="button"
            onClick={() => { setSelected(new Set()); onSelectionChange?.([]); }}
            className="text-xs font-medium text-indigo-600 underline underline-offset-2 hover:text-indigo-800"
          >
            Clear
          </button>
        </div>
      )}

      {/* ── Mobile: stacked label/value cards ── */}
      {mobileCards && (
        <div className={`sm:hidden ${scrollable ? 'flex-1 overflow-y-auto' : ''}`}>
          {loading ? (
            Array.from({ length: SKELETON_ROWS }).map((_, ri) => (
              <div key={ri} className="px-4 py-3 border-b border-slate-100 space-y-2">
                {mobileColumns.map((col, ci) => (
                  <div key={col.key} className="flex justify-between gap-3">
                    <div className="h-2.5 w-1/3 rounded bg-slate-100 animate-pulse" />
                    <div
                      className="h-2.5 rounded bg-slate-100 animate-pulse"
                      style={{ width: SKEL_WIDTHS[(ri + ci) % SKEL_WIDTHS.length] }}
                    />
                  </div>
                ))}
              </div>
            ))
          ) : sortedData.length === 0 ? (
            <div className="px-4 py-10">
              <EmptyState title={emptyTitle} message={emptyMessage} />
            </div>
          ) : (
            sortedData.map((row, ri) => {
              const key = rowKeys[ri];
              const isSelected = selected.has(key);
              return (
                <div
                  key={key}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={`px-4 py-3 border-b border-slate-100 ${isSelected ? 'bg-indigo-50/60' : ''} ${
                    onRowClick ? 'cursor-pointer active:bg-slate-50' : ''
                  }`}
                >
                  {selectable && (
                    <div className="flex justify-end pb-1" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleRow(key)}
                        className="h-3.5 w-3.5 accent-indigo-600 cursor-pointer"
                      />
                    </div>
                  )}
                  {mobileColumns.map((col) => (
                    <div key={col.key} className="flex justify-between items-start gap-3 py-0.5">
                      <span className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400 shrink-0 pt-1">
                        {col.header}
                      </span>
                      <span className="text-xs text-slate-700 text-right flex-1 min-w-0">
                        {renderCell(col, row, ri)}
                      </span>
                    </div>
                  ))}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* ── Desktop table ── */}
      <div
        className={`${mobileCards ? 'hidden sm:block' : ''} ${
          scrollable ? 'flex-1 overflow-auto' : 'overflow-x-auto'
        }`}
      >
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              {selectable && (
                <th className="sticky top-0 z-10 bg-slate-50 w-11 px-4 py-3 text-center">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    ref={(el) => { if (el) el.indeterminate = someSelected && !allSelected; }}
                    onChange={toggleAll}
                    className="h-3.5 w-3.5 accent-indigo-600 cursor-pointer"
                  />
                </th>
              )}
              {columns.map((col) => (
                <th
                  key={col.key}
                  onClick={() => col.sortable && handleSort(col.key)}
                  style={{ width: col.width }}
                  className={`sticky top-0 z-10 bg-slate-50 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap px-4 py-3 ${alignClass(col.align)} ${
                    col.sortable ? 'cursor-pointer select-none' : ''
                  } ${col.headerClassName ?? ''}`}
                >
                  <span className={`inline-flex items-center gap-1 ${col.align === 'right' ? 'flex-row-reverse' : ''}`}>
                    {col.header}
                    {col.sortable && (
                      sortKey === col.key
                        ? sortDir === 'asc'
                          ? <ArrowUp className="h-3 w-3 text-indigo-600" />
                          : <ArrowDown className="h-3 w-3 text-indigo-600" />
                        : <ArrowUpDown className="h-3 w-3 text-slate-300" />
                    )}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              Array.from({ length: SKELETON_ROWS }).map((_, ri) => (
                <tr key={ri}>
                  {selectable && (
                    <td className="px-4 py-3">
                      <div className="h-3.5 w-3.5 rounded bg-slate-100 animate-pulse" />
                    </td>
                  )}
                  {columns.map((col, ci) => (
                    <td key={col.key} className="px-4 py-3">
                      <div
                        className="h-3 rounded bg-slate-100 animate-pulse"
                        style={{ width: SKEL_WIDTHS[(ri + ci) % SKEL_WIDTHS.length] }}
                      />
                    </td>
                  ))}
                </tr>
              ))
            ) : sortedData.length === 0 ? (
              <tr>
                <td colSpan={colCount} className="px-4 py-10">
                  <EmptyState title={emptyTitle} message={emptyMessage} />
                </td>
              </tr>
            ) : (
              sortedData.map((row, ri) => {
                const key = rowKeys[ri];
                const isSelected = selected.has(key);
                return (
                  <tr
                    key={key}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={`${isSelected ? 'bg-indigo-50/60' : ''} ${
                      onRowClick ? 'hover:bg-slate-50/80 dark:hover:bg-(--card) cursor-pointer transition-colors' : 'hover:bg-slate-50/50 dark:hover:bg-(--card) transition-colors'
                    }`}
                  >
                    {selectable && (
                      <td className="px-4 py-3 text-center" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleRow(key)}
                          className="h-3.5 w-3.5 accent-indigo-600 cursor-pointer"
                        />
                      </td>
                    )}
                    {columns.map((col) => (
                      <td key={col.key} className={`px-4 py-3 text-slate-700 align-middle ${alignClass(col.align)} ${col.className ?? ''}`}>
                        {renderCell(col, row, ri)}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {showPagination && (
        <div className="shrink-0 border-t border-slate-200 bg-white">
          <DataTablePagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={effectiveTotal}
            pageSize={pageSize}
            onPageChange={onPageChange!}
            onPageSizeChange={onPageSizeChange}
          />
        </div>
      )}
    </div>
  );
}

/* ── Built-in pagination footer (opt-in via onPageChange) ───────────────────
   Visually consistent with the standalone shared/ui/Pagination component,
   plus numbered page buttons and an optional rows-per-page select — kept
   local to this file since its prop names (totalItems/pageSize) differ from
   Pagination's (total/pageLimit). */

interface DataTablePaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
}

function buildPageRange(current: number, total: number): (number | '…')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: (number | '…')[] = [];
  const delta = 2;
  let prev = 0;
  for (let i = 1; i <= total; i++) {
    if (i === 1 || i === total || (i >= current - delta && i <= current + delta)) {
      if (prev && i - prev > 1) pages.push('…');
      pages.push(i);
      prev = i;
    }
  }
  return pages;
}

function DataTablePagination({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
}: DataTablePaginationProps) {
  const from = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const to = Math.min(currentPage * pageSize, totalItems);
  const pages = buildPageRange(currentPage, totalPages);

  const navBtn = 'h-8 w-8 flex items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed shrink-0';
  const pageBtn = (active: boolean) =>
    `h-8 w-8 flex items-center justify-center rounded-lg text-xs font-semibold shrink-0 transition-colors ${
      active ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:bg-slate-100'
    }`;

  return (
    <div className="flex items-center justify-between flex-wrap gap-2 px-4 py-3">
      <span className="text-xs text-slate-400">
        {totalItems === 0
          ? 'No results'
          : <>Showing <span className="font-semibold text-slate-600">{from}</span>–<span className="font-semibold text-slate-600">{to}</span> of <span className="font-semibold text-slate-600">{totalItems}</span></>}
      </span>

      <div className="flex items-center gap-2">
        {onPageSizeChange && (
          <>
            <span className="text-xs text-slate-400 hidden sm:inline">Rows</span>
            <select
              value={pageSize}
              onChange={(e) => { onPageSizeChange(Number(e.target.value)); onPageChange(1); }}
              className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-600 outline-none cursor-pointer"
            >
              {PAGE_SIZE_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </>
        )}

        <button onClick={() => onPageChange(currentPage - 1)} disabled={currentPage <= 1} className={navBtn}>
          <ChevronLeft className="h-4 w-4" />
        </button>

        <div className="hidden sm:flex items-center gap-1">
          {pages.map((p, i) =>
            p === '…' ? (
              <span key={`e${i}`} className="w-5 text-center text-xs text-slate-300">…</span>
            ) : (
              <button key={p} onClick={() => onPageChange(p)} className={pageBtn(p === currentPage)}>
                {p}
              </button>
            ),
          )}
        </div>

        <span className="sm:hidden px-3 h-8 rounded-lg bg-indigo-600 text-white text-xs font-semibold flex items-center whitespace-nowrap">
          {currentPage} / {totalPages}
        </span>

        <button onClick={() => onPageChange(currentPage + 1)} disabled={currentPage >= totalPages} className={navBtn}>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export default DataTable;
