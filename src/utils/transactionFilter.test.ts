import { describe, expect, it } from 'vitest';
import { EMPTY_FILTERS, filterTransactions } from './transactionFilter';
import { tx } from '@/services/__testutils__';

const list = [
  tx({ id: 'a', type: 'income', amount: 1, date: '2026-12-01', description: 'Fade cut' }),
  tx({ id: 'b', type: 'expense', amount: 2, date: '2026-12-05', description: 'Pomade', categoryId: 'exp-supplies' }),
  tx({ id: 'c', type: 'income', amount: 3, date: '2026-12-10', description: 'Beard', categoryId: 'inc-beard', notes: 'regular client' }),
];
const names = (id: string) => ({ 'inc-haircut': 'Haircut', 'inc-beard': 'Beard Trim', 'exp-supplies': 'Shop Supplies' })[id] ?? '';

describe('filterTransactions', () => {
  it('sorts newest and oldest first', () => {
    expect(filterTransactions(list, EMPTY_FILTERS, names).map((t) => t.id)).toEqual(['c', 'b', 'a']);
    expect(filterTransactions(list, { ...EMPTY_FILTERS, sort: 'oldest' }, names).map((t) => t.id)).toEqual(['a', 'b', 'c']);
  });
  it('filters by type, category and date', () => {
    expect(filterTransactions(list, { ...EMPTY_FILTERS, type: 'expense' }, names).map((t) => t.id)).toEqual(['b']);
    expect(filterTransactions(list, { ...EMPTY_FILTERS, categoryId: 'inc-beard' }, names).map((t) => t.id)).toEqual(['c']);
    expect(filterTransactions(list, { ...EMPTY_FILTERS, from: '2026-12-02', to: '2026-12-10' }, names).map((t) => t.id)).toEqual(['c', 'b']);
  });
  it('searches description, notes and category name', () => {
    expect(filterTransactions(list, { ...EMPTY_FILTERS, query: 'pomade' }, names).map((t) => t.id)).toEqual(['b']);
    expect(filterTransactions(list, { ...EMPTY_FILTERS, query: 'CLIENT' }, names).map((t) => t.id)).toEqual(['c']);
    expect(filterTransactions(list, { ...EMPTY_FILTERS, query: 'haircut' }, names).map((t) => t.id)).toEqual(['a']);
    expect(filterTransactions(list, { ...EMPTY_FILTERS, query: 'zzz' }, names)).toEqual([]);
  });
});
