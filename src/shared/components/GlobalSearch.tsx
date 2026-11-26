import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { Search, X, Clock, CornerDownLeft, ArrowUp, ArrowDown, Command, Loader2, Compass } from 'lucide-react';
import { Pill, Users, Truck, Receipt } from 'lucide-react';
import { useSessionStore, checkFeatureEnabled } from '@/features/auth/store/sessionStore';
import { type FeatureKey } from '@/shared/features/featureRegistry';
import { usePermission } from '@/shared/lib/usePermission';
import { refLabel } from '@/shared/lib/refs';
import { exitDelay } from '@/shared/lib/motion';
import { getVisibleLinks, type NavigationLink } from '@/app/navigation';
import { ALL_OPTIONAL_MODULES, type Role } from '@/shared/types';
import * as medicineApi from '@/features/medicine/api/medicine.api';
import * as customerApi from '@/features/customer/api/customer.api';
import * as supplierApi from '@/features/supplier/api/supplier.api';
import * as invoiceApi from '@/features/invoice/api/invoice.api';

/* ── Types ──────────────────────────────────────────────────────────────── */

/** Lucide icons take both; NavigationLink's narrower type omits `style`. */
type IconType = React.ComponentType<{ className?: string; style?: React.CSSProperties }>;

type CategoryKey = 'medicine' | 'customer' | 'supplier' | 'invoice';

interface ResultItem {
  id: string;
  category: CategoryKey | 'page';
  title: string;
  subtitle?: string;
  /** Where selecting this result takes you (see buildUrl). */
  url: string;
}

interface CategoryState {
  loading: boolean;
  error: boolean;
  items: ResultItem[];
}

interface CategoryConfig {
  key: CategoryKey;
  label: string;
  icon: IconType;
  /** RESOURCES value gating read access — matches the backend's requirePermission. */
  resource: string;
  featureKey: FeatureKey;
  /** List route the results deep-link into. */
  route: string;
  fetch: (query: string) => Promise<ResultItem[]>;
}

/* ── Helpers ────────────────────────────────────────────────────────────── */

const MIN_QUERY = 2;
const DEBOUNCE_MS = 300;
const RESULTS_PER_CATEGORY = 5;
const RECENT_KEY = 'pharma_global_search_recent_v1';
const MAX_RECENT = 6;

function useDebounced<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

/**
 * There are no detail routes in this app — every record is viewed through a
 * drawer opened from its list page. So a result can't link to `/customers/:id`;
 * it links to the list with the term pre-seeded, and the page reads `?q=` into
 * its own search box (see Customers.tsx et al). Matching the record by name is
 * then one glance rather than a second search.
 */
const buildUrl = (route: string, term: string) => `${route}?q=${encodeURIComponent(term)}`;

/**
 * Lower is better. The API does a substring regex, so an exact or prefix hit
 * can land anywhere in the returned page — rerank locally so the obvious match
 * is never buried under one that merely contains the term mid-word.
 */
function scoreMatch(item: ResultItem, query: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 5;
  const title = item.title.toLowerCase();
  if (title === q) return 0;
  if (title.startsWith(q)) return 1;
  if (title.split(/\s+/).some((w) => w.startsWith(q))) return 2;
  if (title.includes(q)) return 3;
  if (item.subtitle?.toLowerCase().includes(q)) return 4;
  return 5;
}

const rank = (items: ResultItem[], query: string) =>
  [...items].sort((a, b) => scoreMatch(a, query) - scoreMatch(b, query));

/**
 * Power-user prefixes — "med: dolo" searches only medicines. Several aliases
 * map to each category so whichever word comes to mind works.
 */
const OPERATORS: Record<string, CategoryKey> = {
  m: 'medicine', med: 'medicine', medicine: 'medicine', medicines: 'medicine', drug: 'medicine', item: 'medicine',
  c: 'customer', cust: 'customer', customer: 'customer', customers: 'customer', patient: 'customer',
  s: 'supplier', sup: 'supplier', supplier: 'supplier', suppliers: 'supplier', vendor: 'supplier', distributor: 'supplier',
  i: 'invoice', inv: 'invoice', invoice: 'invoice', invoices: 'invoice', bill: 'invoice', sale: 'invoice',
};

function parseOperator(raw: string): { category: CategoryKey | null; rest: string } {
  const m = raw.match(/^([a-zA-Z]+):\s*(.*)$/);
  if (!m) return { category: null, rest: raw };
  const category = OPERATORS[m[1].toLowerCase()];
  return category ? { category, rest: m[2] } : { category: null, rest: raw };
}

function loadRecent(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

function saveRecent(list: string[]) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  } catch {
    /* storage unavailable (private mode, quota) — recents are a convenience */
  }
}

/** Wraps the matched span so the eye lands on why a row is here. */
const Highlight: React.FC<{ text: string; query: string }> = ({ text, query }) => {
  const q = query.trim();
  if (!q) return <>{text}</>;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="rounded-[2px] px-px" style={{ background: 'var(--indigo-100)', color: 'var(--indigo-text)' }}>
        {text.slice(idx, idx + q.length)}
      </mark>
      {text.slice(idx + q.length)}
    </>
  );
};

/* ── Categories ─────────────────────────────────────────────────────────── */

const CATEGORIES: CategoryConfig[] = [
  {
    key: 'medicine',
    label: 'Medicines',
    icon: Pill,
    resource: 'medicine_management',
    featureKey: 'medicine_management',
    route: '/medicines',
    fetch: async (q) => {
      const res = await medicineApi.listMedicines({ search: q, limit: RESULTS_PER_CATEGORY, page: 1 });
      return res.docs.map((m) => ({
        id: String(m._id),
        category: 'medicine' as const,
        title: m.name,
        subtitle: [m.genericName, m.manufacturer, m.medicineId].filter(Boolean).join(' · ') || undefined,
        url: buildUrl('/medicines', m.name),
      }));
    },
  },
  {
    key: 'customer',
    label: 'Customers',
    icon: Users,
    resource: 'customer_management',
    featureKey: 'customer_management',
    route: '/customers',
    fetch: async (q) => {
      const res = await customerApi.listCustomers({ search: q, limit: RESULTS_PER_CATEGORY, page: 1 });
      return res.docs.map((c) => ({
        id: String(c._id),
        category: 'customer' as const,
        title: c.name,
        subtitle: [c.phone, c.customerId].filter(Boolean).join(' · ') || undefined,
        url: buildUrl('/customers', c.name),
      }));
    },
  },
  {
    key: 'supplier',
    label: 'Suppliers',
    icon: Truck,
    resource: 'supplier_management',
    featureKey: 'supplier_management',
    route: '/suppliers',
    fetch: async (q) => {
      const res = await supplierApi.listSuppliers({ search: q, limit: RESULTS_PER_CATEGORY, page: 1 });
      return res.docs.map((s) => ({
        id: String(s._id),
        category: 'supplier' as const,
        title: s.name,
        subtitle: [s.phone, s.supplierId].filter(Boolean).join(' · ') || undefined,
        url: buildUrl('/suppliers', s.name),
      }));
    },
  },
  {
    key: 'invoice',
    label: 'Invoices',
    icon: Receipt,
    resource: 'invoice_management',
    featureKey: 'invoice_management',
    route: '/invoices',
    fetch: async (q) => {
      const res = await invoiceApi.listInvoices({ search: q, limit: RESULTS_PER_CATEGORY, page: 1 });
      return res.docs.map((i) => ({
        id: String(i._id),
        category: 'invoice' as const,
        title: i.invNo ?? 'Invoice',
        subtitle: [i.customerId ? refLabel(i.customerId, '') : '', i.grandTotal != null ? `₹${i.grandTotal}` : '']
          .filter(Boolean)
          .join(' · ') || undefined,
        url: buildUrl('/invoices', i.invNo ?? ''),
      }));
    },
  },
];

const emptyState = (): Record<CategoryKey, CategoryState> =>
  CATEGORIES.reduce(
    (acc, c) => ({ ...acc, [c.key]: { loading: false, error: false, items: [] } }),
    {} as Record<CategoryKey, CategoryState>,
  );

/* ── Component ──────────────────────────────────────────────────────────── */

/**
 * Search across every module from one box, opened with ⌘K / Ctrl+K.
 *
 * Two kinds of result, deliberately:
 *
 *  • Pages — matched entirely client-side against NAVIGATION_LINKS, so they
 *    respond from the first keystroke instead of waiting on the debounce. The
 *    nav is the source of truth rather than a parallel shortcut list, which
 *    means a new page is searchable the moment it is added to the sidebar and
 *    inherits the same role/module/permission gating for free.
 *
 *  • Records — a parallel fan-out to each module the user may read. Categories
 *    the session has no read permission on are never fetched at all, rather
 *    than fetched and filtered out of the display.
 *
 * Stale responses are dropped by request id: a slow medicine query returning
 * after the user has typed two more characters must not overwrite the newer
 * results.
 */
export const GlobalSearch: React.FC = () => {
  const navigate = useNavigate();
  const { hasPermission } = usePermission();
  const currentUser = useSessionStore((s) => s.currentUser);
  const business = useSessionStore((s) => s.business);
  const featureConfig = useSessionStore((s) => s.featureConfig);

  const inputRef = useRef<HTMLInputElement>(null);
  const requestId = useRef(0);

  const [isOpen, setIsOpen] = useState(false); // portal mounted
  const [shown, setShown] = useState(false);   // transition state
  const exitTimer = useRef<number | undefined>(undefined);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Record<CategoryKey, CategoryState>>(emptyState);
  const [activeIndex, setActiveIndex] = useState(0);
  const [recent, setRecent] = useState<string[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<CategoryKey | null>(null);

  const debouncedQuery = useDebounced(query, DEBOUNCE_MS);

  const categories = useMemo(
    () =>
      CATEGORIES.filter(
        (c) =>
          hasPermission(c.resource, 'read') &&
          checkFeatureEnabled(c.featureKey, featureConfig, business),
      ),
    [hasPermission, featureConfig, business],
  );

  // A typed operator is the more explicit, more recent signal, so it wins over
  // a chip left active from an earlier search.
  const parsed = useMemo(() => parseOperator(debouncedQuery.trim()), [debouncedQuery]);
  const effectiveCategory = parsed.category ?? categoryFilter;
  const term = (parsed.category ? parsed.rest : debouncedQuery).trim();

  /**
   * The fetch effect keys off this string, not off an array.
   *
   * `usePermission()` builds `hasPermission` fresh on every render, so any memo
   * derived from it yields a new array each time — and an effect depending on
   * that array re-runs every render. Since this effect calls setResults, that
   * is a render loop that re-fires every category's API call forever. Depending
   * on a primitive breaks the cycle by value equality regardless of how many
   * new function identities the render produces.
   */
  const visibleKeys = CATEGORIES.filter(
    (c) =>
      hasPermission(c.resource, 'read') &&
      checkFeatureEnabled(c.featureKey, featureConfig, business) &&
      (!effectiveCategory || c.key === effectiveCategory),
  )
    .map((c) => c.key)
    .join(',');

  const visibleCategories = useMemo(
    () =>
      visibleKeys
        ? (visibleKeys.split(',') as CategoryKey[]).map((k) => CATEGORIES.find((c) => c.key === k)!)
        : [],
    [visibleKeys],
  );

  const pages: ResultItem[] = useMemo(() => {
    const raw = query.trim().toLowerCase();
    if (!raw || effectiveCategory) return []; // a filter means "find records", not pages
    const links = getVisibleLinks(
      (currentUser?.role ?? '') as Role,
      business?.enabledModules ?? ALL_OPTIONAL_MODULES,
      hasPermission,
      (key) => checkFeatureEnabled(key, featureConfig, business),
    );
    return links
      .filter((l: NavigationLink) => l.name.toLowerCase().includes(raw) || l.key.toLowerCase().includes(raw))
      .sort((a, b) => {
        const rankOf = (l: NavigationLink) => (l.name.toLowerCase().startsWith(raw) ? 0 : 1);
        return rankOf(a) - rankOf(b);
      })
      .slice(0, 5)
      .map((l) => ({ id: l.key, category: 'page' as const, title: l.name, subtitle: l.group, url: l.path }));
  }, [query, effectiveCategory, currentUser, business, featureConfig, hasPermission]);

  const open = useCallback(() => {
    setRecent(loadRecent());
    setIsOpen(true);
  }, []);

  /**
   * Animate out, then unmount. The query and results are cleared only after the
   * panel has gone — resetting them immediately would empty the list in front
   * of the user for the duration of the fade, which reads as a glitch rather
   * than a dismissal.
   */
  const close = useCallback(() => {
    setShown(false);
    exitTimer.current = window.setTimeout(() => {
      setIsOpen(false);
      setQuery('');
      setActiveIndex(0);
      setResults(emptyState());
      setCategoryFilter(null);
    }, exitDelay());
  }, []);

  // Paint the closed state first, then open on the next frame — without a start
  // value to interpolate from the panel would simply appear.
  useEffect(() => {
    if (!isOpen) return;
    const frame = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(frame);
  }, [isOpen]);

  useEffect(() => () => { if (exitTimer.current !== undefined) window.clearTimeout(exitTimer.current); }, []);

  /* ⌘K / Ctrl+K to open, Escape to close */
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isOpen) close();
        else open();
      } else if (e.key === 'Escape' && isOpen) {
        close();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, open, close]);

  /* Focus the box and freeze the page behind it while open */
  useEffect(() => {
    if (!isOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const t = setTimeout(() => inputRef.current?.focus(), 30);
    return () => {
      document.body.style.overflow = previous;
      clearTimeout(t);
    };
  }, [isOpen]);

  /* Fan out to every permitted module in parallel */
  useEffect(() => {
    if (!isOpen) return;
    if (term.length < MIN_QUERY) {
      setResults(emptyState());
      return;
    }

    const id = ++requestId.current;
    setResults((prev) => {
      const next = { ...prev };
      visibleCategories.forEach((c) => { next[c.key] = { ...next[c.key], loading: true, error: false }; });
      return next;
    });

    visibleCategories.forEach((cat) => {
      cat.fetch(term)
        .then((items) => {
          if (id !== requestId.current) return; // a newer query has since started
          setResults((prev) => ({ ...prev, [cat.key]: { loading: false, error: false, items: rank(items, term) } }));
        })
        .catch(() => {
          if (id !== requestId.current) return;
          setResults((prev) => ({ ...prev, [cat.key]: { loading: false, error: true, items: [] } }));
        });
    });
  }, [term, isOpen, visibleKeys, visibleCategories]);

  const flat = useMemo(
    () => [...pages, ...visibleCategories.flatMap((c) => results[c.key].items)],
    [pages, results, visibleCategories],
  );

  const indexOf = useMemo(() => {
    const map = new Map<string, number>();
    flat.forEach((r, i) => map.set(`${r.category}-${r.id}`, i));
    return map;
  }, [flat]);

  useEffect(() => { setActiveIndex(0); }, [flat.length, query]);

  const go = useCallback((item: ResultItem) => {
    const next = [item.title, ...recent.filter((r) => r !== item.title)].slice(0, MAX_RECENT);
    setRecent(next);
    saveRecent(next);
    navigate(item.url);
    close();
  }, [recent, navigate, close]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, Math.max(flat.length - 1, 0)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const picked = flat[activeIndex];
      if (picked) go(picked);
    }
  };

  const loadingAny = visibleCategories.some((c) => results[c.key].loading);
  const isShort = term.length > 0 && term.length < MIN_QUERY;

  /* ── Trigger ──────────────────────────────────────────────────────────── */

  const trigger = (
    <>
      <button
        type="button"
        onClick={open}
        aria-label="Search everything"
        title="Search everything (⌘K)"
        className="lg:hidden flex h-9 w-9 items-center justify-center rounded-lg border transition-colors hover:bg-[var(--subtle)] shrink-0"
        style={{ borderColor: 'var(--border-soft)', color: 'var(--secondary)' }}
      >
        <Search className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={open}
        aria-label="Search everything"
        title="Search everything (⌘K)"
        className="hidden lg:flex h-9 items-center gap-2 rounded-lg border px-2.5 w-44 xl:w-56 transition-colors hover:opacity-80 shrink-0"
        style={{ background: 'var(--subtle)', borderColor: 'var(--border-soft)' }}
      >
        <Search className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--faint)' }} />
        <span className="flex-1 text-left truncate" style={{ fontSize: 12, color: 'var(--placeholder)' }}>
          Search everything…
        </span>
        <span
          className="flex items-center gap-0.5 rounded border px-1 shrink-0"
          style={{ fontSize: 10, borderColor: 'var(--border-soft)', color: 'var(--faint)', fontFamily: 'var(--font-mono)' }}
        >
          <Command className="h-2.5 w-2.5" />K
        </span>
      </button>
    </>
  );

  /* ── Overlay ──────────────────────────────────────────────────────────── */

  const overlay = isOpen ? (
    <div
      className={`fixed inset-0 z-[100] flex items-start justify-center px-3 sm:px-4 pt-4 sm:pt-[10vh] pb-6
                  transition-opacity duration-200 ease-out motion-reduce:transition-none
                  ${shown ? 'opacity-100' : 'opacity-0'}`}
      style={{ background: 'var(--overlay)' }}
      onClick={close}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search everything"
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-2xl rounded-2xl border shadow-2xl flex flex-col overflow-hidden max-h-[75vh]
                    transform transition-all duration-200 ease-out will-change-transform
                    motion-reduce:transition-none
                    ${shown ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-[0.97] -translate-y-2'}`}
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        {/* Input row */}
        <div className="flex items-center gap-2.5 px-4 py-3 border-b shrink-0" style={{ borderColor: 'var(--border)' }}>
          {loadingAny
            ? <Loader2 className="h-4 w-4 animate-spin shrink-0" style={{ color: 'var(--indigo-600)' }} />
            : <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--faint)' }} />}
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Search medicines, customers, suppliers, invoices…"
            className="flex-1 bg-transparent border-none outline-none"
            style={{ fontSize: 14, color: 'var(--body)' }}
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} aria-label="Clear" className="p-1 rounded hover:opacity-70">
              <X className="h-3.5 w-3.5" style={{ color: 'var(--faint)' }} />
            </button>
          )}
        </div>

        {/* Category chips */}
        {categories.length > 1 && (
          <div className="flex items-center gap-1.5 px-4 py-2 border-b overflow-x-auto hide-scrollbar shrink-0" style={{ borderColor: 'var(--border-soft)' }}>
            <button
              type="button"
              onClick={() => setCategoryFilter(null)}
              className="rounded-full border px-2.5 py-1 shrink-0 transition-colors"
              style={{
                fontSize: 11,
                borderColor: !categoryFilter ? 'var(--indigo-border)' : 'var(--border-soft)',
                background: !categoryFilter ? 'var(--indigo-active)' : 'transparent',
                color: !categoryFilter ? 'var(--indigo-text)' : 'var(--muted-text)',
              }}
            >
              All
            </button>
            {categories.map((c) => {
              const on = categoryFilter === c.key;
              return (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setCategoryFilter((prev) => (prev === c.key ? null : c.key))}
                  className="flex items-center gap-1.5 rounded-full border px-2.5 py-1 shrink-0 transition-colors"
                  style={{
                    fontSize: 11,
                    borderColor: on ? 'var(--indigo-border)' : 'var(--border-soft)',
                    background: on ? 'var(--indigo-active)' : 'transparent',
                    color: on ? 'var(--indigo-text)' : 'var(--muted-text)',
                  }}
                >
                  <c.icon className="h-3 w-3" />
                  {c.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Results */}
        <div className="flex-1 overflow-y-auto">
          {!query.trim() ? (
            recent.length > 0 ? (
              <div className="py-2">
                <p className="px-4 pb-1.5 uppercase tracking-wide" style={{ fontSize: 10, color: 'var(--faint)' }}>Recent</p>
                {recent.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setQuery(r)}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-left hover:bg-[var(--subtle)]"
                  >
                    <Clock className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--faint)' }} />
                    <span className="truncate" style={{ fontSize: 13, color: 'var(--secondary)' }}>{r}</span>
                  </button>
                ))}
              </div>
            ) : (
              <EmptyHint text="Start typing to search across every module." />
            )
          ) : isShort ? (
            <EmptyHint text={`Type at least ${MIN_QUERY} characters to search records.`} />
          ) : flat.length === 0 && !loadingAny ? (
            <EmptyHint text={`No matches for “${query.trim()}”.`} />
          ) : (
            <div className="py-1.5">
              {pages.length > 0 && (
                <Section label="Pages">
                  {pages.map((p) => (
                    <Row
                      key={`page-${p.id}`}
                      item={p}
                      query={query.trim()}
                      icon={Compass}
                      active={indexOf.get(`page-${p.id}`) === activeIndex}
                      onHover={() => setActiveIndex(indexOf.get(`page-${p.id}`) ?? 0)}
                      onSelect={() => go(p)}
                    />
                  ))}
                </Section>
              )}

              {visibleCategories.map((cat) => {
                const state = results[cat.key];
                if (!state.loading && !state.error && state.items.length === 0) return null;
                return (
                  <Section key={cat.key} label={cat.label}>
                    {state.loading && <RowSkeleton />}
                    {state.error && (
                      <p className="px-4 py-2" style={{ fontSize: 12, color: 'var(--warning)' }}>
                        Couldn’t load {cat.label.toLowerCase()}.
                      </p>
                    )}
                    {state.items.map((item) => (
                      <Row
                        key={`${cat.key}-${item.id}`}
                        item={item}
                        query={term}
                        icon={cat.icon}
                        active={indexOf.get(`${cat.key}-${item.id}`) === activeIndex}
                        onHover={() => setActiveIndex(indexOf.get(`${cat.key}-${item.id}`) ?? 0)}
                        onSelect={() => go(item)}
                      />
                    ))}
                  </Section>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer legend */}
        <div
          className="flex items-center gap-3 px-4 py-2 border-t shrink-0"
          style={{ borderColor: 'var(--border-soft)', fontSize: 10.5, color: 'var(--faint)' }}
        >
          <Legend icon={ArrowUp} extra={ArrowDown} text="navigate" />
          <Legend icon={CornerDownLeft} text="open" />
          <span className="ml-auto hidden sm:inline">Tip: type <b style={{ color: 'var(--muted-text)' }}>med:</b> or <b style={{ color: 'var(--muted-text)' }}>cust:</b> to narrow</span>
        </div>
      </div>
    </div>
  ) : null;

  return (
    <>
      {trigger}
      {typeof document !== 'undefined' && overlay ? createPortal(overlay, document.body) : null}
    </>
  );
};

/* ── Presentational bits ────────────────────────────────────────────────── */

const Section: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="pb-1">
    <p className="px-4 py-1 uppercase tracking-wide" style={{ fontSize: 10, color: 'var(--faint)' }}>{label}</p>
    {children}
  </div>
);

const Row: React.FC<{
  item: ResultItem;
  query: string;
  icon: IconType;
  active: boolean;
  onHover: () => void;
  onSelect: () => void;
}> = ({ item, query, icon: Icon, active, onHover, onSelect }) => (
  <button
    type="button"
    onClick={onSelect}
    onMouseEnter={onHover}
    className="w-full flex items-center gap-2.5 px-4 py-2 text-left transition-colors"
    style={{ background: active ? 'var(--indigo-active)' : 'transparent' }}
  >
    <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: active ? 'var(--indigo-600)' : 'var(--faint)' }} />
    <span className="min-w-0 flex-1">
      <span className="block truncate" style={{ fontSize: 13, color: 'var(--body)', fontWeight: active ? 600 : 500 }}>
        <Highlight text={item.title} query={query} />
      </span>
      {item.subtitle && (
        <span className="block truncate" style={{ fontSize: 11, color: 'var(--muted-text)' }}>{item.subtitle}</span>
      )}
    </span>
  </button>
);

const RowSkeleton: React.FC = () => (
  <div className="px-4 py-2 flex items-center gap-2.5">
    <span className="h-3.5 w-3.5 rounded animate-pulse shrink-0" style={{ background: 'var(--muted)' }} />
    <span className="h-3 rounded animate-pulse" style={{ background: 'var(--muted)', width: '40%' }} />
  </div>
);

const EmptyHint: React.FC<{ text: string }> = ({ text }) => (
  <p className="px-4 py-8 text-center" style={{ fontSize: 12.5, color: 'var(--muted-text)' }}>{text}</p>
);

const Legend: React.FC<{ icon: IconType; extra?: IconType; text: string }> = ({
  icon: Icon, extra: Extra, text,
}) => (
  <span className="flex items-center gap-1">
    <kbd className="rounded border px-1" style={{ borderColor: 'var(--border-soft)' }}><Icon className="h-2.5 w-2.5" /></kbd>
    {Extra && <kbd className="rounded border px-1" style={{ borderColor: 'var(--border-soft)' }}><Extra className="h-2.5 w-2.5" /></kbd>}
    {text}
  </span>
);

export default GlobalSearch;
