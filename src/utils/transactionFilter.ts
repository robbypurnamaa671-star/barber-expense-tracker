import type { Transaction, TransactionType } from '@/types';

export interface TransactionFilters {
  query: string;
  type: TransactionType | 'all';
  categoryId: string; // '' = all
  from: string; // '' = open
  to: string; // '' = open
  sort: 'newest' | 'oldest';
}

export const EMPTY_FILTERS: TransactionFilters = { query: '', type: 'all', categoryId: '', from: '', to: '', sort: 'newest' };

/** Simple client-side filtering; the dataset is small enough that no pagination is needed. */
export function filterTransactions(
  list: Transaction[],
  f: TransactionFilters,
  categoryName: (id: string) => string,
): Transaction[] {
  const q = f.query.trim().toLowerCase();
  const out = list.filter((t) => {
    if (f.type !== 'all' && t.type !== f.type) return false;
    if (f.categoryId && t.categoryId !== f.categoryId) return false;
    if (f.from && t.date < f.from) return false;
    if (f.to && t.date > f.to) return false;
    if (q) {
      const hay = `${t.description} ${t.notes ?? ''} ${categoryName(t.categoryId)}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  out.sort((a, b) => {
    const cmp = a.date === b.date ? a.createdAt.localeCompare(b.createdAt) : a.date.localeCompare(b.date);
    return f.sort === 'newest' ? -cmp : cmp;
  });
  return out;
}

export function activeFilterCount(f: TransactionFilters): number {
  return [f.type !== 'all', !!f.categoryId, !!f.from, !!f.to, f.sort !== 'newest'].filter(Boolean).length;
}
