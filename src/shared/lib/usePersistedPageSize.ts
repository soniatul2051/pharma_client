import { useCallback, useState } from 'react';
import { PAGE_SIZE_OPTIONS } from '@/shared/ui/DataTable';

/**
 * Rows-per-page, remembered across sessions.
 *
 * Keyed per table rather than shared globally: someone who wants 100 rows of
 * stock ledger rarely wants 100 invoices, and a single global setting means
 * changing it on one screen silently reflows every other. The cost is one
 * localStorage entry per table, which is nothing.
 *
 * The stored value is validated against PAGE_SIZE_OPTIONS on read. Anything
 * else — a stale value from before the options changed, or something a user
 * typed into devtools — falls back to the default, because a `<select>` whose
 * value matches no `<option>` renders blank and looks broken.
 */
const PREFIX = 'pharma_page_size_';

const read = (key: string, fallback: number): number => {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (raw === null) return fallback;
    const parsed = Number(raw);
    return PAGE_SIZE_OPTIONS.includes(parsed) ? parsed : fallback;
  } catch {
    // Private mode / storage disabled — the preference is a convenience.
    return fallback;
  }
};

/**
 * @param key   stable identifier for the table, e.g. 'invoices'
 * @param fallback used when nothing is stored yet
 * @returns [pageSize, setPageSize] — drop-in for useState in a DataTable page
 */
export function usePersistedPageSize(key: string, fallback = 20): [number, (size: number) => void] {
  // Lazy initialiser so localStorage is read once on mount, not every render.
  const [pageSize, setPageSize] = useState(() => read(key, fallback));

  const update = useCallback(
    (size: number) => {
      setPageSize(size);
      try {
        localStorage.setItem(PREFIX + key, String(size));
      } catch {
        // Storage full or unavailable — the size still applies for this session.
      }
    },
    [key],
  );

  return [pageSize, update];
}
