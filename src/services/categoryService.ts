import type { Category, CategoryInput, TransactionType } from '@/types';
import { generateId } from '@/utils/id';
import { hasErrors, isValidCategory, validateCategoryInput } from '@/utils/validation';
import { AppError } from './errors';
import { STORAGE_KEYS, StorageError, getItem, registerRecordValidator, setItem } from './storage';
import { transactionService } from './transactionService';

registerRecordValidator(STORAGE_KEYS.categories, isValidCategory);

export const CATEGORY_COLORS = [
  '#43B581', '#477C62', '#2F9E8F', '#4C8DD6', '#7C6FD6', '#B56FD6',
  '#D66FA4', '#E47777', '#E6AE54', '#D9884A', '#9BA35A', '#929B94',
];

export const CATEGORY_ICONS = [
  'scissors', 'user-round', 'palette', 'sparkles', 'droplets', 'star', 'smile', 'brush',
  'package', 'house', 'zap', 'droplet', 'wifi', 'armchair', 'users', 'megaphone',
  'car', 'wrench', 'tag', 'shopping-bag', 'coffee', 'receipt', 'gift', 'banknote',
] as const;

type DefaultDef = { id: string; name: string; type: TransactionType; icon: string; color: string };

export const DEFAULT_CATEGORIES: DefaultDef[] = [
  { id: 'inc-haircut', name: 'Haircut', type: 'income', icon: 'scissors', color: '#43B581' },
  { id: 'inc-beard', name: 'Beard Trim', type: 'income', icon: 'user-round', color: '#2F9E8F' },
  { id: 'inc-coloring', name: 'Hair Coloring', type: 'income', icon: 'palette', color: '#B56FD6' },
  { id: 'inc-treatment', name: 'Hair Treatment', type: 'income', icon: 'sparkles', color: '#E6AE54' },
  { id: 'inc-wash', name: 'Hair Wash', type: 'income', icon: 'droplets', color: '#4C8DD6' },
  { id: 'inc-other', name: 'Other Services', type: 'income', icon: 'star', color: '#929B94' },
  { id: 'exp-supplies', name: 'Shop Supplies', type: 'expense', icon: 'package', color: '#E6AE54' },
  { id: 'exp-rent', name: 'Rent', type: 'expense', icon: 'house', color: '#E47777' },
  { id: 'exp-electricity', name: 'Electricity', type: 'expense', icon: 'zap', color: '#D9884A' },
  { id: 'exp-water', name: 'Water', type: 'expense', icon: 'droplet', color: '#4C8DD6' },
  { id: 'exp-internet', name: 'Internet', type: 'expense', icon: 'wifi', color: '#7C6FD6' },
  { id: 'exp-equipment', name: 'Equipment', type: 'expense', icon: 'armchair', color: '#2F9E8F' },
  { id: 'exp-salary', name: 'Staff Salary', type: 'expense', icon: 'users', color: '#D66FA4' },
  { id: 'exp-marketing', name: 'Marketing', type: 'expense', icon: 'megaphone', color: '#B56FD6' },
  { id: 'exp-transport', name: 'Transportation', type: 'expense', icon: 'car', color: '#9BA35A' },
  { id: 'exp-maintenance', name: 'Maintenance', type: 'expense', icon: 'wrench', color: '#477C62' },
  { id: 'exp-other', name: 'Other', type: 'expense', icon: 'tag', color: '#929B94' },
];

const DEFAULT_NAME_BY_ID = new Map(DEFAULT_CATEGORIES.map((c) => [c.id, c.name]));

/** True when a default category still has its original English name (so it can be translated). */
export function hasOriginalDefaultName(c: Category): boolean {
  return c.isDefault && DEFAULT_NAME_BY_ID.get(c.id) === c.name;
}

export function buildDefaultCategories(now: Date = new Date()): Category[] {
  const ts = now.toISOString();
  return DEFAULT_CATEGORIES.map((d) => ({ ...d, isDefault: true, createdAt: ts }));
}

function readAll(): Category[] | null {
  const value = getItem<unknown>(STORAGE_KEYS.categories, null);
  if (value === null) return null;
  if (!Array.isArray(value)) {
    throw new StorageError('corrupted', 'Categories have an unexpected format.', STORAGE_KEYS.categories);
  }
  return value as Category[];
}

function writeAll(list: Category[]) {
  setItem(STORAGE_KEYS.categories, list);
}

function normalizeName(name: string) {
  return name.trim().replace(/\s+/g, ' ');
}

function assertUniqueName(list: Category[], name: string, type: TransactionType, exceptId?: string) {
  const lower = name.toLowerCase();
  if (list.some((c) => c.type === type && c.id !== exceptId && c.name.toLowerCase() === lower)) {
    throw new AppError('error.categoryDuplicate', { name: 'error.categoryDuplicate' });
  }
}

export const categoryService = {
  /** Returns categories, seeding defaults on first use and restoring any missing default. */
  getAll(): Category[] {
    const existing = readAll();
    if (existing === null) {
      const defaults = buildDefaultCategories();
      writeAll(defaults);
      return defaults;
    }
    const ids = new Set(existing.map((c) => c.id));
    const missing = buildDefaultCategories().filter((d) => !ids.has(d.id));
    if (missing.length) {
      const next = [...existing, ...missing];
      writeAll(next);
      return next;
    }
    return existing;
  },

  getById(id: string): Category | undefined {
    return this.getAll().find((c) => c.id === id);
  },

  create(input: CategoryInput, now: Date = new Date()): Category {
    const name = normalizeName(input.name ?? '');
    const errors = validateCategoryInput({ ...input, name });
    if (hasErrors(errors)) throw new AppError('error.validation', errors as Record<string, string>);
    const list = this.getAll();
    assertUniqueName(list, name, input.type);
    const category: Category = {
      id: generateId(),
      name,
      type: input.type,
      icon: input.icon || 'tag',
      color: input.color,
      isDefault: false,
      createdAt: now.toISOString(),
    };
    writeAll([...list, category]);
    return category;
  },

  /** Name, icon and colour can change. The type cannot, because transactions depend on it. */
  update(id: string, input: Omit<CategoryInput, 'type'>): Category {
    const list = this.getAll();
    const index = list.findIndex((c) => c.id === id);
    if (index === -1) throw new AppError('error.categoryNotFound');
    const current = list[index];
    const name = normalizeName(input.name ?? '');
    const errors = validateCategoryInput({ ...input, name, type: current.type });
    if (hasErrors(errors)) throw new AppError('error.validation', errors as Record<string, string>);
    assertUniqueName(list, name, current.type, id);
    const updated: Category = { ...current, name, icon: input.icon || current.icon, color: input.color };
    const next = [...list];
    next[index] = updated;
    writeAll(next);
    return updated;
  },

  /**
   * Deletes a custom category. Default categories cannot be deleted. When transactions use the
   * category, `reassignTo` must name another category of the same type; those transactions are
   * moved first so no record is left pointing at a missing category.
   */
  remove(id: string, reassignTo?: string): { moved: number } {
    const list = this.getAll();
    const category = list.find((c) => c.id === id);
    if (!category) throw new AppError('error.categoryNotFound');
    if (category.isDefault) throw new AppError('error.categoryDefault');
    const used = transactionService.countByCategory(id);
    let moved = 0;
    if (used > 0) {
      const target = list.find((c) => c.id === reassignTo);
      if (!target || target.id === id || target.type !== category.type) {
        throw new AppError('error.categoryInUse');
      }
      moved = transactionService.reassignCategory(id, target.id);
    }
    writeAll(list.filter((c) => c.id !== id));
    return { moved };
  },

  replaceAll(list: Category[]): void {
    if (!list.every(isValidCategory)) throw new AppError('error.validation');
    writeAll(list);
  },
};
