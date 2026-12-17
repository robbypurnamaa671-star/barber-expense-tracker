import type { DateFormat, DateRange, LanguageCode } from '@/types';

const pad = (n: number) => String(n).padStart(2, '0');

/** Local calendar date as YYYY-MM-DD (never UTC, to avoid off-by-one around midnight). */
export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayISO(now: Date = new Date()): string {
  return toISODate(now);
}

/** Parses YYYY-MM-DD as a local date at midnight. Returns null when invalid. */
export function parseISODate(value: string): Date | null {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null;
  return date;
}

export function isValidISODate(value: string): boolean {
  return parseISODate(value) !== null;
}

export function addDays(iso: string, days: number): string {
  const d = parseISODate(iso)!;
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

/** Month key YYYY-MM */
export function monthKey(iso: string): string {
  return iso.slice(0, 7);
}

export function startOfMonth(d: Date): string {
  return toISODate(new Date(d.getFullYear(), d.getMonth(), 1));
}

export function endOfMonth(d: Date): string {
  return toISODate(new Date(d.getFullYear(), d.getMonth() + 1, 0));
}

export function monthRange(year: number, monthIndex: number): DateRange {
  return {
    start: toISODate(new Date(year, monthIndex, 1)),
    end: toISODate(new Date(year, monthIndex + 1, 0)),
  };
}

export function currentMonthRange(now: Date = new Date()): DateRange {
  return monthRange(now.getFullYear(), now.getMonth());
}

export function previousMonthRange(now: Date = new Date()): DateRange {
  return monthRange(now.getFullYear(), now.getMonth() - 1);
}

/** Week starting Monday. */
export function currentWeekRange(now: Date = new Date()): DateRange {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const offset = (d.getDay() + 6) % 7;
  const start = new Date(d);
  start.setDate(d.getDate() - offset);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  return { start: toISODate(start), end: toISODate(end) };
}

export function currentYearRange(now: Date = new Date()): DateRange {
  return { start: `${now.getFullYear()}-01-01`, end: `${now.getFullYear()}-12-31` };
}

export function isInRange(iso: string, range: DateRange): boolean {
  return iso >= range.start && iso <= range.end;
}

/** Number of calendar days in an inclusive range. */
export function daysInRange(range: DateRange): number {
  const s = parseISODate(range.start);
  const e = parseISODate(range.end);
  if (!s || !e || e < s) return 0;
  // Use UTC of the calendar dates to avoid DST hour drift.
  const ms = Date.UTC(e.getFullYear(), e.getMonth(), e.getDate()) - Date.UTC(s.getFullYear(), s.getMonth(), s.getDate());
  return Math.round(ms / 86400000) + 1;
}

export function eachDay(range: DateRange): string[] {
  const out: string[] = [];
  const n = daysInRange(range);
  for (let i = 0; i < n; i++) out.push(addDays(range.start, i));
  return out;
}

export function eachMonth(range: DateRange): string[] {
  const out: string[] = [];
  const s = parseISODate(range.start);
  const e = parseISODate(range.end);
  if (!s || !e) return out;
  const cur = new Date(s.getFullYear(), s.getMonth(), 1);
  while (cur <= e) {
    out.push(`${cur.getFullYear()}-${pad(cur.getMonth() + 1)}`);
    cur.setMonth(cur.getMonth() + 1);
  }
  return out;
}

export function localeFor(lang: LanguageCode): string {
  return lang === 'id' ? 'id-ID' : 'en-US';
}

export function formatDate(iso: string, format: DateFormat, lang: LanguageCode = 'en'): string {
  const d = parseISODate(iso);
  if (!d) return iso;
  if (format === 'iso') return iso;
  if (format === 'short') {
    return new Intl.DateTimeFormat(localeFor(lang), { day: '2-digit', month: '2-digit', year: 'numeric' }).format(d);
  }
  return new Intl.DateTimeFormat(localeFor(lang), { day: 'numeric', month: 'short', year: 'numeric' }).format(d);
}

export function formatDateTime(isoTimestamp: string, lang: LanguageCode = 'en'): string {
  const d = new Date(isoTimestamp);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat(localeFor(lang), { dateStyle: 'medium', timeStyle: 'short' }).format(d);
}

export function formatLongToday(now: Date, lang: LanguageCode = 'en'): string {
  return new Intl.DateTimeFormat(localeFor(lang), { weekday: 'long', month: 'long', day: 'numeric' }).format(now);
}

export function formatMonthLabel(key: string, lang: LanguageCode = 'en'): string {
  const [y, m] = key.split('-').map(Number);
  return new Intl.DateTimeFormat(localeFor(lang), { month: 'short', year: '2-digit' }).format(new Date(y, m - 1, 1));
}

export function formatDayShort(iso: string, lang: LanguageCode = 'en'): string {
  const d = parseISODate(iso);
  if (!d) return iso;
  return new Intl.DateTimeFormat(localeFor(lang), { day: 'numeric', month: 'short' }).format(d);
}

export function relativeDayLabel(iso: string, now: Date = new Date()): 'today' | 'yesterday' | null {
  const t = todayISO(now);
  if (iso === t) return 'today';
  if (iso === addDays(t, -1)) return 'yesterday';
  return null;
}

export function greetingKey(now: Date = new Date()): 'morning' | 'afternoon' | 'evening' {
  const h = now.getHours();
  if (h < 12) return 'morning';
  if (h < 18) return 'afternoon';
  return 'evening';
}
