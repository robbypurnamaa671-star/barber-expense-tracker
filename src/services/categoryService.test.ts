import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_CATEGORIES, categoryService } from './categoryService';
import { transactionService } from './transactionService';

beforeEach(() => localStorage.clear());

describe('categoryService', () => {
  it('seeds the default categories', () => {
    const all = categoryService.getAll();
    expect(all).toHaveLength(DEFAULT_CATEGORIES.length);
    expect(all.filter((c) => c.type === 'income')).toHaveLength(6);
    expect(all.filter((c) => c.type === 'expense')).toHaveLength(11);
  });

  it('creates, edits and rejects duplicate names', () => {
    const c = categoryService.create({ name: '  Kids Cut ', type: 'income', icon: 'smile', color: '#43B581' });
    expect(c.name).toBe('Kids Cut');
    expect(() => categoryService.create({ name: 'kids cut', type: 'income', icon: 'smile', color: '#43B581' })).toThrow();
    const edited = categoryService.update(c.id, { name: 'Child Haircut', icon: 'star', color: '#E6AE54' });
    expect(edited.name).toBe('Child Haircut');
    expect(edited.type).toBe('income');
  });

  it('never deletes default categories', () => {
    categoryService.getAll();
    expect(() => categoryService.remove('inc-haircut')).toThrow();
  });

  it('requires referenced transactions to be moved before deleting', () => {
    const c = categoryService.create({ name: 'Pomade', type: 'expense', icon: 'package', color: '#E6AE54' });
    const t = transactionService.create({
      type: 'expense', amount: 1000, categoryId: c.id, description: '', date: '2026-12-17', paymentMethod: 'cash',
    });
    expect(() => categoryService.remove(c.id)).toThrow();
    expect(() => categoryService.remove(c.id, 'inc-haircut')).toThrow(); // wrong type
    expect(categoryService.remove(c.id, 'exp-supplies')).toEqual({ moved: 1 });
    expect(transactionService.getById(t.id)?.categoryId).toBe('exp-supplies');
    expect(categoryService.getById(c.id)).toBeUndefined();
  });
});
