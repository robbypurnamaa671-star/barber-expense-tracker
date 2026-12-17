/**
 * All financial calculations live here. Every figure is derived from the saved
 * transaction list on demand — no totals are ever stored or updated by hand.
 * Dates are local calendar dates (YYYY-MM-DD), so filtering uses the device timezone.
 */
import type { DateRange, Transaction, TransactionType } from '@/types';
import {
  currentMonthRange,
  daysInRange,
  eachDay,
  eachMonth,
  isInRange,
  monthKey,
  previousMonthRange,
  todayISO,
} from '@/utils/date';

export interface Totals {
  income: number;
  expenses: number;
  net: number;
  /** Expenses / income * 100, or null when income is zero (shown as "N/A"). */
  expenseRatio: number | null;
}

export interface CategoryTotal {
  categoryId: string;
  total: number;
  count: number;
  /** Share of the type's total in the range, 0–100. */
  percentage: number;
}

export interface DayTotal {
  date: string;
  total: number;
}

export interface SeriesPoint {
  key: string;
  income: number;
  expenses: number;
}

export interface MonthComparison {
  current: Totals;
  previous: Totals;
  /** Percentage change vs previous month, null when previous month had no value. */
  incomeChange: number | null;
  expenseChange: number | null;
  netDifference: number;
}

const inRange = (t: Transaction, range?: DateRange) => !range || isInRange(t.date, range);

function sumType(txs: Transaction[], type: TransactionType, predicate: (t: Transaction) => boolean): number {
  let total = 0;
  for (const t of txs) if (t.type === type && predicate(t)) total += t.amount;
  return total;
}

export function sumByType(txs: Transaction[], type: TransactionType, range?: DateRange): number {
  return sumType(txs, type, (t) => inRange(t, range));
}

export function filterByRange(txs: Transaction[], range: DateRange): Transaction[] {
  return txs.filter((t) => isInRange(t.date, range));
}

// ----- Daily -----

export function getDailyIncome(txs: Transaction[], date: string = todayISO()): number {
  return sumType(txs, 'income', (t) => t.date === date);
}

export function getDailyExpenses(txs: Transaction[], date: string = todayISO()): number {
  return sumType(txs, 'expense', (t) => t.date === date);
}

export function getDailyNet(txs: Transaction[], date: string = todayISO()): number {
  return getDailyIncome(txs, date) - getDailyExpenses(txs, date);
}

// ----- Monthly (month = "YYYY-MM") -----

export function getMonthlyIncome(txs: Transaction[], month: string = monthKey(todayISO())): number {
  return sumType(txs, 'income', (t) => monthKey(t.date) === month);
}

export function getMonthlyExpenses(txs: Transaction[], month: string = monthKey(todayISO())): number {
  return sumType(txs, 'expense', (t) => monthKey(t.date) === month);
}

export function getMonthlyNet(txs: Transaction[], month: string = monthKey(todayISO())): number {
  return getMonthlyIncome(txs, month) - getMonthlyExpenses(txs, month);
}

// ----- Ratios & totals -----

export function getExpenseRatio(income: number, expenses: number): number | null {
  if (income <= 0) return null;
  return (expenses / income) * 100;
}

export function getTotals(txs: Transaction[], range?: DateRange): Totals {
  const income = sumByType(txs, 'income', range);
  const expenses = sumByType(txs, 'expense', range);
  return { income, expenses, net: income - expenses, expenseRatio: getExpenseRatio(income, expenses) };
}

// ----- Category breakdown -----

function byCategory(txs: Transaction[], type: TransactionType, range?: DateRange): CategoryTotal[] {
  const map = new Map<string, { total: number; count: number }>();
  let grand = 0;
  for (const t of txs) {
    if (t.type !== type || !inRange(t, range)) continue;
    const entry = map.get(t.categoryId) ?? { total: 0, count: 0 };
    entry.total += t.amount;
    entry.count += 1;
    map.set(t.categoryId, entry);
    grand += t.amount;
  }
  return [...map.entries()]
    .map(([categoryId, v]) => ({
      categoryId,
      total: v.total,
      count: v.count,
      percentage: grand > 0 ? (v.total / grand) * 100 : 0,
    }))
    .sort((a, b) => b.total - a.total || a.categoryId.localeCompare(b.categoryId));
}

export function getIncomeByCategory(txs: Transaction[], range?: DateRange): CategoryTotal[] {
  return byCategory(txs, 'income', range);
}

export function getExpensesByCategory(txs: Transaction[], range?: DateRange): CategoryTotal[] {
  return byCategory(txs, 'expense', range);
}

export function getHighestExpenseCategory(txs: Transaction[], range?: DateRange): CategoryTotal | null {
  return getExpensesByCategory(txs, range)[0] ?? null;
}

// ----- Averages -----

/**
 * Number of days to average over: the days of the range that have already happened
 * (a month in progress is averaged over the days so far, not the whole month).
 */
export function elapsedDays(range: DateRange, now: Date = new Date()): number {
  const today = todayISO(now);
  if (range.start > today) return 0;
  const end = range.end < today ? range.end : today;
  return daysInRange({ start: range.start, end });
}

export function getAverageDailyIncome(txs: Transaction[], range: DateRange, now: Date = new Date()): number | null {
  const days = elapsedDays(range, now);
  if (days === 0) return null;
  return sumByType(txs, 'income', range) / days;
}

export function getAverageDailyExpenses(txs: Transaction[], range: DateRange, now: Date = new Date()): number | null {
  const days = elapsedDays(range, now);
  if (days === 0) return null;
  return sumByType(txs, 'expense', range) / days;
}

// ----- Best / worst days -----

function dailyTotals(txs: Transaction[], type: TransactionType, range?: DateRange): DayTotal[] {
  const map = new Map<string, number>();
  for (const t of txs) {
    if (t.type !== type || !inRange(t, range)) continue;
    map.set(t.date, (map.get(t.date) ?? 0) + t.amount);
  }
  return [...map.entries()].map(([date, total]) => ({ date, total }));
}

/** Highest income day among days with recorded income. Ties go to the earliest date. */
export function getHighestIncomeDay(txs: Transaction[], range?: DateRange): DayTotal | null {
  const days = dailyTotals(txs, 'income', range);
  if (!days.length) return null;
  return days.reduce((best, d) => (d.total > best.total || (d.total === best.total && d.date < best.date) ? d : best));
}

/** Lowest income day among days that have recorded income (days without records are not counted). */
export function getLowestIncomeDay(txs: Transaction[], range?: DateRange): DayTotal | null {
  const days = dailyTotals(txs, 'income', range);
  if (days.length < 2) return null;
  return days.reduce((low, d) => (d.total < low.total || (d.total === low.total && d.date < low.date) ? d : low));
}

// ----- Month comparison -----

function pctChange(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return ((current - previous) / previous) * 100;
}

export function getPreviousMonthComparison(txs: Transaction[], now: Date = new Date()): MonthComparison {
  const current = getTotals(txs, currentMonthRange(now));
  const previous = getTotals(txs, previousMonthRange(now));
  return {
    current,
    previous,
    incomeChange: pctChange(current.income, previous.income),
    expenseChange: pctChange(current.expenses, previous.expenses),
    netDifference: current.net - previous.net,
  };
}

// ----- Chart series -----

/** Daily buckets for ranges up to 62 days, otherwise monthly buckets. */
export function getIncomeExpenseSeries(txs: Transaction[], range: DateRange): { granularity: 'day' | 'month'; points: SeriesPoint[] } {
  const days = daysInRange(range);
  const granularity = days <= 62 ? 'day' : 'month';
  const keys = granularity === 'day' ? eachDay(range) : eachMonth(range);
  const index = new Map<string, SeriesPoint>(keys.map((k) => [k, { key: k, income: 0, expenses: 0 }]));
  for (const t of txs) {
    if (!isInRange(t.date, range)) continue;
    const point = index.get(granularity === 'day' ? t.date : monthKey(t.date));
    if (!point) continue;
    if (t.type === 'income') point.income += t.amount;
    else point.expenses += t.amount;
  }
  return { granularity, points: [...index.values()] };
}

// ----- Insights (only from real data) -----

export type Insight =
  | { kind: 'largestExpenseCategory'; categoryId: string; percentage: number }
  | { kind: 'incomeVsLastMonth'; direction: 'more' | 'less' | 'same'; change: number | null }
  | { kind: 'expenseRatio'; ratio: number }
  | { kind: 'bestDay'; date: string; total: number };

export function getDashboardInsights(txs: Transaction[], now: Date = new Date()): Insight[] {
  const insights: Insight[] = [];
  const month = currentMonthRange(now);
  const monthTx = filterByRange(txs, month);
  if (monthTx.length === 0) return insights;

  const largest = getHighestExpenseCategory(monthTx);
  const expenseCategories = getExpensesByCategory(monthTx).length;
  if (largest && expenseCategories >= 2) {
    insights.push({ kind: 'largestExpenseCategory', categoryId: largest.categoryId, percentage: largest.percentage });
  }

  const cmp = getPreviousMonthComparison(txs, now);
  if (cmp.previous.income > 0 && cmp.current.income > 0) {
    const direction = cmp.current.income > cmp.previous.income ? 'more' : cmp.current.income < cmp.previous.income ? 'less' : 'same';
    insights.push({ kind: 'incomeVsLastMonth', direction, change: cmp.incomeChange });
  }

  if (cmp.current.expenseRatio !== null && cmp.current.expenses > 0) {
    insights.push({ kind: 'expenseRatio', ratio: cmp.current.expenseRatio });
  }

  const incomeDays = dailyTotals(monthTx, 'income');
  if (incomeDays.length >= 3) {
    const best = getHighestIncomeDay(monthTx)!;
    insights.push({ kind: 'bestDay', date: best.date, total: best.total });
  }
  return insights;
}
