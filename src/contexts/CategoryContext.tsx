import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Category, CategoryInput, TransactionType } from '@/types';
import { categoryService, hasOriginalDefaultName } from '@/services/categoryService';
import { SettingsContext } from './SettingsContext';
import { TransactionContext } from './TransactionContext';

export interface CategoryContextValue {
  categories: Category[];
  byType: (type: TransactionType) => Category[];
  getCategory: (id: string) => Category | undefined;
  /** Display name, translated for untouched default categories. */
  nameOf: (idOrCategory: string | Category | undefined) => string;
  create: (input: CategoryInput) => Category;
  update: (id: string, input: Omit<CategoryInput, 'type'>) => Category;
  remove: (id: string, reassignTo?: string) => { moved: number };
  reload: () => void;
}

export const CategoryContext = createContext<CategoryContextValue | null>(null);

export function CategoryProvider({ children }: { children: ReactNode }) {
  const settingsCtx = useContext(SettingsContext);
  const txCtx = useContext(TransactionContext);
  const [categories, setCategories] = useState<Category[]>(() => categoryService.getAll());

  const reload = useCallback(() => setCategories(categoryService.getAll()), []);
  const reloadTransactions = txCtx?.reload;

  const create = useCallback((input: CategoryInput) => {
    const c = categoryService.create(input);
    reload();
    return c;
  }, [reload]);

  const update = useCallback((id: string, input: Omit<CategoryInput, 'type'>) => {
    const c = categoryService.update(id, input);
    reload();
    return c;
  }, [reload]);

  const remove = useCallback((id: string, reassignTo?: string) => {
    const result = categoryService.remove(id, reassignTo);
    reload();
    // Reassigned transactions changed in storage, so refresh them too.
    if (result.moved > 0) reloadTransactions?.();
    return result;
  }, [reload, reloadTransactions]);

  const t = settingsCtx?.t;
  const value = useMemo<CategoryContextValue>(() => {
    const byId = new Map(categories.map((c) => [c.id, c]));
    const nameOf = (x: string | Category | undefined) => {
      const c = typeof x === 'string' ? byId.get(x) : x;
      if (!c) return t ? t('common.uncategorized') : 'Unknown category';
      return hasOriginalDefaultName(c) && t ? t(`cat.${c.id}`) : c.name;
    };
    return {
      categories,
      byType: (type) => categories.filter((c) => c.type === type),
      getCategory: (id) => byId.get(id),
      nameOf,
      create,
      update,
      remove,
      reload,
    };
  }, [categories, t, create, update, remove, reload]);

  return <CategoryContext.Provider value={value}>{children}</CategoryContext.Provider>;
}
