import { useContext } from 'react';
import { TransactionContext, type TransactionContextValue } from '@/contexts/TransactionContext';

export function useTransactions(): TransactionContextValue {
  const ctx = useContext(TransactionContext);
  if (!ctx) throw new Error('useTransactions must be used inside TransactionProvider');
  return ctx;
}
