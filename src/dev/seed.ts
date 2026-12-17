/**
 * Demo data for trying the app. It is never loaded automatically: the user must tap
 * "Load demo transactions" (shown in development builds, or when enabled in Settings).
 * Demo records carry a fixed id prefix so they can be removed in one step without
 * touching real records.
 */
import type { TransactionInput } from '@/types';
import { addDays, todayISO } from '@/utils/date';
import { generateId } from '@/utils/id';
import { STORAGE_KEYS, getItem, setItem } from '@/services/storage';
import { categoryService } from '@/services/categoryService';
import type { Transaction } from '@/types';

export const DEMO_PREFIX = 'demo-';

export const isDemoId = (id: string) => id.startsWith(DEMO_PREFIX);

function demoRows(): Array<TransactionInput & { daysAgo: number }> {
  return [
    { daysAgo: 0, type: 'income', amount: 500_000, categoryId: 'inc-haircut', description: 'Haircuts (10 clients)', date: '', paymentMethod: 'cash' },
    { daysAgo: 0, type: 'income', amount: 150_000, categoryId: 'inc-beard', description: 'Beard trims', date: '', paymentMethod: 'ewallet' },
    { daysAgo: 0, type: 'expense', amount: 75_000, categoryId: 'exp-supplies', description: 'Hair wax purchase', date: '', paymentMethod: 'cash' },
    { daysAgo: 1, type: 'income', amount: 250_000, categoryId: 'inc-treatment', description: 'Hair treatment', date: '', paymentMethod: 'bank' },
    { daysAgo: 1, type: 'income', amount: 420_000, categoryId: 'inc-haircut', description: 'Haircuts (7 clients)', date: '', paymentMethod: 'cash' },
    { daysAgo: 2, type: 'expense', amount: 200_000, categoryId: 'exp-electricity', description: 'Electricity token', date: '', paymentMethod: 'ewallet' },
    { daysAgo: 3, type: 'expense', amount: 150_000, categoryId: 'exp-supplies', description: 'Shaving cream & razors', date: '', paymentMethod: 'cash' },
    { daysAgo: 3, type: 'income', amount: 360_000, categoryId: 'inc-haircut', description: 'Haircuts (6 clients)', date: '', paymentMethod: 'cash' },
    { daysAgo: 5, type: 'income', amount: 300_000, categoryId: 'inc-coloring', description: 'Hair coloring', date: '', paymentMethod: 'bank' },
    { daysAgo: 6, type: 'expense', amount: 50_000, categoryId: 'exp-transport', description: 'Fuel for supply run', date: '', paymentMethod: 'cash' },
    { daysAgo: 8, type: 'income', amount: 540_000, categoryId: 'inc-haircut', description: 'Haircuts (9 clients)', date: '', paymentMethod: 'cash' },
    { daysAgo: 12, type: 'expense', amount: 1_500_000, categoryId: 'exp-rent', description: 'Monthly shop rent', date: '', paymentMethod: 'bank' },
    { daysAgo: 20, type: 'income', amount: 480_000, categoryId: 'inc-haircut', description: 'Haircuts (8 clients)', date: '', paymentMethod: 'cash' },
    { daysAgo: 25, type: 'expense', amount: 100_000, categoryId: 'exp-internet', description: 'Internet package', date: '', paymentMethod: 'ewallet' },
    { daysAgo: 33, type: 'income', amount: 1_800_000, categoryId: 'inc-haircut', description: 'Haircuts (week total)', date: '', paymentMethod: 'cash' },
    { daysAgo: 35, type: 'expense', amount: 1_500_000, categoryId: 'exp-rent', description: 'Monthly shop rent', date: '', paymentMethod: 'bank' },
    { daysAgo: 40, type: 'income', amount: 90_000, categoryId: 'inc-wash', description: 'Hair wash', date: '', paymentMethod: 'cash' },
  ];
}

export function loadDemoData(now: Date = new Date()): number {
  categoryService.getAll(); // make sure default categories exist
  const today = todayISO(now);
  const existing = getItem<Transaction[]>(STORAGE_KEYS.transactions, []);
  const ts = now.toISOString();
  const demo: Transaction[] = demoRows().map(({ daysAgo, ...row }) => ({
    ...row,
    date: addDays(today, -daysAgo),
    id: `${DEMO_PREFIX}${generateId()}`,
    createdAt: ts,
    updatedAt: ts,
  }));
  setItem(STORAGE_KEYS.transactions, [...existing, ...demo]);
  return demo.length;
}
