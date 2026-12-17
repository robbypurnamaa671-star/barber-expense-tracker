import { beforeEach, describe, expect, it } from 'vitest';
import {
  elapsedDays,
  getAverageDailyExpenses,
  getAverageDailyIncome,
  getDailyExpenses,
  getDailyIncome,
  getDailyNet,
  getDashboardInsights,
  getExpenseRatio,
  getExpensesByCategory,
  getHighestExpenseCategory,
  getHighestIncomeDay,
  getIncomeByCategory,
  getIncomeExpenseSeries,
  getLowestIncomeDay,
  getMonthlyExpenses,
  getMonthlyIncome,
  getMonthlyNet,
  getPreviousMonthComparison,
  getTotals,
} from './financeService';
import { transactionService } from './transactionService';
import { tx } from './__testutils__';

const NOW = new Date(2026, 11, 17, 10, 0, 0); // 17 Dec 2026, local time

describe('no transactions', () => {
  it('returns zeros and nulls', () => {
    expect(getDailyIncome([], '2026-12-17')).toBe(0);
    expect(getDailyExpenses([], '2026-12-17')).toBe(0);
    expect(getDailyNet([], '2026-12-17')).toBe(0);
    expect(getMonthlyIncome([], '2026-12')).toBe(0);
    expect(getMonthlyExpenses([], '2026-12')).toBe(0);
    expect(getMonthlyNet([], '2026-12')).toBe(0);
    expect(getTotals([])).toEqual({ income: 0, expenses: 0, net: 0, expenseRatio: null });
    expect(getIncomeByCategory([])).toEqual([]);
    expect(getExpensesByCategory([])).toEqual([]);
    expect(getHighestIncomeDay([])).toBeNull();
    expect(getLowestIncomeDay([])).toBeNull();
    expect(getHighestExpenseCategory([])).toBeNull();
    expect(getDashboardInsights([], NOW)).toEqual([]);
    const cmp = getPreviousMonthComparison([], NOW);
    expect(cmp.incomeChange).toBeNull();
    expect(cmp.expenseChange).toBeNull();
  });
});

describe('income only', () => {
  const list = [
    tx({ type: 'income', amount: 500_000, date: '2026-12-17' }),
    tx({ type: 'income', amount: 150_000, date: '2026-12-17', categoryId: 'inc-beard' }),
  ];
  it('sums income and leaves expenses at zero', () => {
    expect(getDailyIncome(list, '2026-12-17')).toBe(650_000);
    expect(getDailyExpenses(list, '2026-12-17')).toBe(0);
    expect(getDailyNet(list, '2026-12-17')).toBe(650_000);
    expect(getTotals(list).expenseRatio).toBe(0);
  });
  it('groups income by category with percentages', () => {
    const groups = getIncomeByCategory(list);
    expect(groups.map((g) => g.categoryId)).toEqual(['inc-haircut', 'inc-beard']);
    expect(groups[0].percentage).toBeCloseTo((500 / 650) * 100);
  });
});

describe('expenses only / zero income', () => {
  const list = [tx({ type: 'expense', amount: 75_000, date: '2026-12-17' })];
  it('gives negative net and N/A ratio', () => {
    expect(getDailyNet(list, '2026-12-17')).toBe(-75_000);
    expect(getTotals(list).expenseRatio).toBeNull();
    expect(getExpenseRatio(0, 75_000)).toBeNull();
    expect(getExpenseRatio(0, 0)).toBeNull();
  });
});

describe('multiple transactions', () => {
  const list = [
    tx({ type: 'income', amount: 500_000, date: '2026-12-17' }),
    tx({ type: 'income', amount: 250_000, date: '2026-12-17', categoryId: 'inc-treatment' }),
    tx({ type: 'expense', amount: 75_000, date: '2026-12-17' }),
    tx({ type: 'expense', amount: 200_000, date: '2026-12-16', categoryId: 'exp-electricity' }),
    tx({ type: 'expense', amount: 150_000, date: '2026-12-10' }),
  ];
  it('computes daily figures only for that day', () => {
    expect(getDailyIncome(list, '2026-12-17')).toBe(750_000);
    expect(getDailyExpenses(list, '2026-12-17')).toBe(75_000);
    expect(getDailyNet(list, '2026-12-17')).toBe(675_000);
  });
  it('computes monthly figures without double counting', () => {
    expect(getMonthlyIncome(list, '2026-12')).toBe(750_000);
    expect(getMonthlyExpenses(list, '2026-12')).toBe(425_000);
    expect(getMonthlyNet(list, '2026-12')).toBe(325_000);
    expect(getTotals(list).expenseRatio).toBeCloseTo((425 / 750) * 100);
  });
  it('finds the biggest expense category', () => {
    const top = getHighestExpenseCategory(list)!;
    expect(top.categoryId).toBe('exp-supplies');
    expect(top.total).toBe(225_000);
    expect(top.count).toBe(2);
  });
});

describe('month boundaries', () => {
  const list = [
    tx({ type: 'income', amount: 100, date: '2026-11-30' }),
    tx({ type: 'income', amount: 200, date: '2026-12-01' }),
    tx({ type: 'income', amount: 300, date: '2026-12-31' }),
    tx({ type: 'income', amount: 400, date: '2027-01-01' }),
    tx({ type: 'expense', amount: 50, date: '2026-11-30' }),
  ];
  it('includes first and last day of the month only', () => {
    expect(getMonthlyIncome(list, '2026-12')).toBe(500);
    expect(getMonthlyIncome(list, '2026-11')).toBe(100);
    expect(getMonthlyIncome(list, '2027-01')).toBe(400);
    expect(getMonthlyExpenses(list, '2026-12')).toBe(0);
  });
  it('compares with the previous month, including across a year boundary', () => {
    const cmp = getPreviousMonthComparison(list, NOW);
    expect(cmp.current.income).toBe(500);
    expect(cmp.previous.income).toBe(100);
    expect(cmp.incomeChange).toBeCloseTo(400);
    expect(cmp.expenseChange).toBeCloseTo(-100);
    const jan = getPreviousMonthComparison(list, new Date(2027, 0, 5));
    expect(jan.current.income).toBe(400);
    expect(jan.previous.income).toBe(500);
  });
});

describe('date range filtering', () => {
  const list = [
    tx({ type: 'income', amount: 100, date: '2026-12-01' }),
    tx({ type: 'income', amount: 300, date: '2026-12-05' }),
    tx({ type: 'income', amount: 200, date: '2026-12-09' }),
    tx({ type: 'expense', amount: 90, date: '2026-12-05' }),
    tx({ type: 'expense', amount: 10, date: '2026-12-10' }),
  ];
  const range = { start: '2026-12-01', end: '2026-12-09' };
  it('is inclusive on both ends', () => {
    expect(getTotals(list, range)).toEqual({ income: 600, expenses: 90, net: 510, expenseRatio: 15 });
  });
  it('averages over elapsed days only', () => {
    expect(elapsedDays({ start: '2026-12-01', end: '2026-12-31' }, NOW)).toBe(17);
    expect(elapsedDays({ start: '2027-01-01', end: '2027-01-31' }, NOW)).toBe(0);
    expect(getAverageDailyIncome(list, range, NOW)).toBeCloseTo(600 / 9);
    expect(getAverageDailyExpenses(list, range, NOW)).toBeCloseTo(10);
    expect(getAverageDailyIncome(list, { start: '2027-01-01', end: '2027-01-31' }, NOW)).toBeNull();
  });
  it('finds highest and lowest income days', () => {
    expect(getHighestIncomeDay(list, range)).toEqual({ date: '2026-12-05', total: 300 });
    expect(getLowestIncomeDay(list, range)).toEqual({ date: '2026-12-01', total: 100 });
  });
  it('builds daily chart buckets for short ranges and monthly ones for long ranges', () => {
    const daily = getIncomeExpenseSeries(list, range);
    expect(daily.granularity).toBe('day');
    expect(daily.points).toHaveLength(9);
    expect(daily.points[4]).toEqual({ key: '2026-12-05', income: 300, expenses: 90 });
    const monthly = getIncomeExpenseSeries(list, { start: '2026-01-01', end: '2026-12-31' });
    expect(monthly.granularity).toBe('month');
    expect(monthly.points).toHaveLength(12);
    expect(monthly.points[11]).toEqual({ key: '2026-12', income: 600, expenses: 100 });
  });
});

describe('insights', () => {
  it('only reports insights backed by data', () => {
    const list = [
      tx({ type: 'income', amount: 1000, date: '2026-11-10' }),
      tx({ type: 'income', amount: 2000, date: '2026-12-10' }),
      tx({ type: 'expense', amount: 300, date: '2026-12-11' }),
      tx({ type: 'expense', amount: 60, date: '2026-12-12', categoryId: 'exp-water' }),
    ];
    const kinds = getDashboardInsights(list, NOW).map((i) => i.kind);
    expect(kinds).toContain('largestExpenseCategory');
    expect(kinds).toContain('incomeVsLastMonth');
    expect(kinds).toContain('expenseRatio');
    expect(kinds).not.toContain('bestDay'); // needs 3+ income days
  });
});

describe('editing and deleting transactions (through storage)', () => {
  beforeEach(() => localStorage.clear());

  const base = { description: 'Cut', paymentMethod: 'cash' as const, categoryId: 'inc-haircut' };

  it('editing updates totals without creating duplicates', () => {
    const a = transactionService.create({ ...base, type: 'income', amount: 50_000, date: '2026-12-17' }, NOW);
    transactionService.create({ ...base, type: 'expense', amount: 10_000, date: '2026-12-17', categoryId: 'exp-supplies' }, NOW);
    expect(getDailyNet(transactionService.getAll(), '2026-12-17')).toBe(40_000);

    const edited = transactionService.update(a.id, { ...base, type: 'income', amount: 80_000, date: '2026-12-17' }, new Date(2026, 11, 17, 12));
    const all = transactionService.getAll();
    expect(all).toHaveLength(2);
    expect(edited.id).toBe(a.id);
    expect(edited.createdAt).toBe(a.createdAt);
    expect(edited.updatedAt).not.toBe(a.updatedAt);
    expect(getDailyIncome(all, '2026-12-17')).toBe(80_000);
    expect(getDailyNet(all, '2026-12-17')).toBe(70_000);
  });

  it('moving a transaction to another month moves its total', () => {
    const a = transactionService.create({ ...base, type: 'income', amount: 50_000, date: '2026-12-17' }, NOW);
    transactionService.update(a.id, { ...base, type: 'income', amount: 50_000, date: '2026-11-30' });
    const all = transactionService.getAll();
    expect(getMonthlyIncome(all, '2026-12')).toBe(0);
    expect(getMonthlyIncome(all, '2026-11')).toBe(50_000);
  });

  it('deleting removes the amount from every calculation', () => {
    const a = transactionService.create({ ...base, type: 'income', amount: 50_000, date: '2026-12-17' }, NOW);
    const b = transactionService.create({ ...base, type: 'expense', amount: 20_000, date: '2026-12-17', categoryId: 'exp-rent' }, NOW);
    transactionService.remove(b.id);
    const all = transactionService.getAll();
    expect(all.map((t) => t.id)).toEqual([a.id]);
    expect(getDailyExpenses(all, '2026-12-17')).toBe(0);
    expect(getExpensesByCategory(all)).toEqual([]);
    expect(getTotals(all).expenseRatio).toBe(0);
  });

  it('rejects invalid input and unknown ids', () => {
    expect(() => transactionService.create({ ...base, type: 'income', amount: 0, date: '2026-12-17' })).toThrow();
    expect(() => transactionService.create({ ...base, type: 'income', amount: 10, date: '2026-02-30' })).toThrow();
    expect(() => transactionService.create({ ...base, type: 'income', amount: 10, date: '2026-12-17', categoryId: '' })).toThrow();
    expect(() => transactionService.remove('missing')).toThrow();
    expect(() => transactionService.update('missing', { ...base, type: 'income', amount: 10, date: '2026-12-17' })).toThrow();
    expect(transactionService.getAll()).toHaveLength(0);
  });
});
