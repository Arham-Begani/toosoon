/**
 * Calendar arithmetic on whole days. No time zones, no clock times.
 *
 * A Day is the number of days since 1 January 1970, so "42 days after birth"
 * is addition and nothing else. Months need a calendar, because nine months
 * is anywhere from 273 to 276 days depending on the birth date.
 */
export type Day = number;

const MS = 86_400_000;

export function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** Returns null for a date that does not exist, such as 31 June. */
export function day(y: number, m: number, d: number): Day | null {
  if (![y, m, d].every(Number.isInteger)) return null;
  if (m < 1 || m > 12 || d < 1 || d > daysInMonth(y, m)) return null;
  return Math.round(Date.UTC(y, m - 1, d) / MS);
}

export function parts(n: Day): { y: number; m: number; d: number; dow: number } {
  const t = new Date(n * MS);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), dow: t.getUTCDay() };
}

export function iso(n: Day): string {
  return new Date(n * MS).toISOString().slice(0, 10);
}

export function fromIso(s: string): Day | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  return m ? day(Number(m[1]), Number(m[2]), Number(m[3])) : null;
}

/**
 * Adds calendar months. A child born on 31 May has no "31 February", and the
 * ministry's documents do not say which way to round, so the caller chooses:
 *
 *  - 'earlier' stops at the last day of the month (28 February)
 *  - 'later'   moves to the first of the next month (1 March)
 */
export function addMonths(n: Day, months: number, ifMissing: 'earlier' | 'later'): Day {
  const { y, m, d } = parts(n);
  const total = y * 12 + (m - 1) + months;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  const last = daysInMonth(ny, nm);
  if (d <= last) return day(ny, nm, d)!;
  const end = day(ny, nm, last)!;
  return ifMissing === 'earlier' ? end : end + 1;
}

/**
 * Reads a date the way people write it on a card: 19/10/26, 19-10-2026,
 * 19 10 26 or 191026. Day first, always. Two-digit years mean 20xx.
 */
export function readDate(text: string): Day | null {
  const t = text.trim();
  if (!t) return null;
  let m = /^(\d{1,2})\D+(\d{1,2})\D+(\d{4}|\d{2})$/.exec(t);
  if (!m) m = /^(\d{2})(\d{2})(\d{4}|\d{2})$/.exec(t);
  if (!m) return null;
  const y = Number(m[3]);
  return day(y < 100 ? 2000 + y : y, Number(m[2]), Number(m[1]));
}
