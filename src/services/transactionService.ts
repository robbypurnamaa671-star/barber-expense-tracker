import type { Transaction, TransactionInput } from '@/types';
import { generateId } from '@/utils/id';
import { hasErrors, isValidTransaction, validateTransactionInput } from '@/utils/validation';
import { AppError } from './errors';
import { STORAGE_KEYS, StorageError, getItem, registerRecordValidator, setItem } from './storage';

registerRecordValidator(STORAGE_KEYS.transactions, isValidTransaction);

/** All transaction persistence goes through this module. */

function readAll(): Transaction[] {
  const value = getItem<unknown>(STORAGE_KEYS.transactions, []);
  if (!Array.isArray(value)) {
    throw new StorageError('corrupted', 'Transactions have an unexpected format.', STORAGE_KEYS.transactions);
  }
  return value as Transaction[];
}

function writeAll(list: Transaction[]): void {
  setItem(STORAGE_KEYS.transactions, list);
}

function sanitize(input: TransactionInput): TransactionInput {
  const notes = input.notes?.trim();
  return {
    type: input.type,
    amount: input.amount,
    categoryId: input.categoryId,
    description: input.description.trim(),
    date: input.date,
    paymentMethod: input.paymentMethod,
    ...(notes ? { notes } : {}),
  };
}

function assertValid(input: TransactionInput): void {
  const errors = validateTransactionInput(input);
  if (hasErrors(errors)) throw new AppError('error.validation', errors as Record<string, string>);
}

/** Newest first: by date, then by creation time. */
export function sortTransactions(list: Transaction[], order: 'newest' | 'oldest' = 'newest'): Transaction[] {
  const sorted = [...list].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? -1 : 1;
    return a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0;
  });
  return order === 'newest' ? sorted.reverse() : sorted;
}

export const transactionService = {
  getAll(): Transaction[] {
    return readAll();
  },

  getById(id: string): Transaction | undefined {
    return readAll().find((t) => t.id === id);
  },

  create(input: TransactionInput, now: Date = new Date()): Transaction {
    const clean = sanitize(input);
    assertValid(clean);
    const list = readAll();
    const ts = now.toISOString();
    let id = generateId();
    while (list.some((t) => t.id === id)) id = generateId();
    const tx: Transaction = { ...clean, id, createdAt: ts, updatedAt: ts };
    writeAll([...list, tx]);
    return tx;
  },

  /** Updates the original record in place (same id, same createdAt). Never creates a duplicate. */
  update(id: string, input: TransactionInput, now: Date = new Date()): Transaction {
    const clean = sanitize(input);
    assertValid(clean);
    const list = readAll();
    const index = list.findIndex((t) => t.id === id);
    if (index === -1) throw new AppError('error.transactionNotFound');
    const updated: Transaction = {
      ...clean,
      id,
      createdAt: list[index].createdAt,
      updatedAt: now.toISOString(),
    };
    const next = [...list];
    next[index] = updated;
    writeAll(next);
    return updated;
  },

  remove(id: string): void {
    const list = readAll();
    const next = list.filter((t) => t.id !== id);
    if (next.length === list.length) throw new AppError('error.transactionNotFound');
    writeAll(next);
  },

  /** Removes many by id (used to remove demo data). Returns number removed. */
  removeMany(ids: Set<string>): number {
    const list = readAll();
    const next = list.filter((t) => !ids.has(t.id));
    writeAll(next);
    return list.length - next.length;
  },

  countByCategory(categoryId: string): number {
    return readAll().filter((t) => t.categoryId === categoryId).length;
  },

  /** Moves every transaction from one category to another (used before deleting a category). */
  reassignCategory(fromId: string, toId: string, now: Date = new Date()): number {
    const list = readAll();
    let count = 0;
    const ts = now.toISOString();
    const next = list.map((t) => {
      if (t.categoryId !== fromId) return t;
      count++;
      return { ...t, categoryId: toId, updatedAt: ts };
    });
    if (count > 0) writeAll(next);
    return count;
  },

  replaceAll(list: Transaction[]): void {
    if (!list.every(isValidTransaction)) throw new AppError('error.validation');
    writeAll(list);
  },
};
