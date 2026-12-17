import type { Transaction } from '@/types';

let seq = 0;
export function tx(partial: Partial<Transaction> & Pick<Transaction, 'type' | 'amount' | 'date'>): Transaction {
  seq++;
  return {
    id: partial.id ?? `t${seq}`,
    categoryId: partial.categoryId ?? (partial.type === 'income' ? 'inc-haircut' : 'exp-supplies'),
    description: partial.description ?? '',
    paymentMethod: partial.paymentMethod ?? 'cash',
    createdAt: partial.createdAt ?? '2026-12-01T00:00:00.000Z',
    updatedAt: partial.updatedAt ?? '2026-12-01T00:00:00.000Z',
    ...partial,
  } as Transaction;
}
