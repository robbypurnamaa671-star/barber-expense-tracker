import { createContext, useCallback, useMemo, useState, type ReactNode } from 'react';
import type { Transaction, TransactionInput } from '@/types';
import { sortTransactions, transactionService } from '@/services/transactionService';

export interface TransactionContextValue {
  /** Single source of truth for transactions in the UI, sorted newest first. */
  transactions: Transaction[];
  getById: (id: string) => Transaction | undefined;
  create: (input: TransactionInput) => Transaction;
  update: (id: string, input: TransactionInput) => Transaction;
  remove: (id: string) => void;
  removeMany: (ids: Set<string>) => number;
  reload: () => void;
}

export const TransactionContext = createContext<TransactionContextValue | null>(null);

const load = () => sortTransactions(transactionService.getAll());

export function TransactionProvider({ children }: { children: ReactNode }) {
  const [transactions, setTransactions] = useState<Transaction[]>(load);

  // Every mutation writes to storage first, then re-reads it, so state can never drift from what is saved.
  const reload = useCallback(() => setTransactions(load()), []);

  const create = useCallback((input: TransactionInput) => {
    const tx = transactionService.create(input);
    reload();
    return tx;
  }, [reload]);

  const update = useCallback((id: string, input: TransactionInput) => {
    const tx = transactionService.update(id, input);
    reload();
    return tx;
  }, [reload]);

  const remove = useCallback((id: string) => {
    transactionService.remove(id);
    reload();
  }, [reload]);

  const removeMany = useCallback((ids: Set<string>) => {
    const n = transactionService.removeMany(ids);
    reload();
    return n;
  }, [reload]);

  const value = useMemo<TransactionContextValue>(() => {
    const byId = new Map(transactions.map((t) => [t.id, t]));
    return { transactions, getById: (id) => byId.get(id), create, update, remove, removeMany, reload };
  }, [transactions, create, update, remove, removeMany, reload]);

  return <TransactionContext.Provider value={value}>{children}</TransactionContext.Provider>;
}
