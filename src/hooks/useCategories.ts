import { useContext } from 'react';
import { CategoryContext, type CategoryContextValue } from '@/contexts/CategoryContext';

export function useCategories(): CategoryContextValue {
  const ctx = useContext(CategoryContext);
  if (!ctx) throw new Error('useCategories must be used inside CategoryProvider');
  return ctx;
}
