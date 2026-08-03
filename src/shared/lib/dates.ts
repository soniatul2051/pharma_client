/**
 * `Date#toISOString()` converts to UTC first — for a user in a timezone ahead
 * of UTC (e.g. IST), the local midnight of "today" or "1st of this month"
 * lands on the *previous* UTC calendar day, silently shifting date-range
 * defaults back by one. Build YYYY-MM-DD from local date parts instead.
 */
const pad = (n: number) => String(n).padStart(2, '0');

export const toDateInputValue = (date: Date): string =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const firstOfMonth = (): string => {
  const d = new Date();
  return toDateInputValue(new Date(d.getFullYear(), d.getMonth(), 1));
};

export const today = (): string => toDateInputValue(new Date());

/** Backend date-range filters do `$lte: new Date(to)`, which lands at
 *  midnight and excludes anything recorded later that same day — widen a
 *  plain YYYY-MM-DD "to" value to the end of that day before sending it. */
export const endOfDayISO = (dateStr: string): string => `${dateStr}T23:59:59.999`;
