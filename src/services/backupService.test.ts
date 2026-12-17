import { beforeEach, describe, expect, it } from 'vitest';
import {
  applyImport,
  createBackup,
  escapeCsv,
  parseBackup,
  serializeBackup,
  transactionsToCsv,
} from './backupService';
import { categoryService } from './categoryService';
import { settingsService } from './settingsService';
import { STORAGE_KEYS } from './storage';
import { transactionService } from './transactionService';
import { tx } from './__testutils__';

beforeEach(() => {
  localStorage.clear();
  settingsService.saveSettings({ ...settingsService.getSettings(), onboardingCompleted: true });
  settingsService.saveProfile({ shopName: 'Radit Barber Shop', ownerName: 'Radit' });
});

const input = { type: 'income' as const, amount: 50_000, categoryId: 'inc-haircut', description: 'Cut', date: '2026-12-17', paymentMethod: 'cash' as const };

describe('backup round trip', () => {
  it('exports and re-imports everything (replace mode)', () => {
    transactionService.create(input);
    const text = serializeBackup(createBackup());
    localStorage.clear();
    const backup = parseBackup(text);
    applyImport(backup, 'replace');
    expect(transactionService.getAll()).toHaveLength(1);
    expect(settingsService.getProfile().shopName).toBe('Radit Barber Shop');
    expect(settingsService.getSettings().onboardingCompleted).toBe(true);
  });

  it('merges without duplicating records', () => {
    const a = transactionService.create(input);
    const text = serializeBackup(createBackup());
    transactionService.create({ ...input, amount: 1 });
    applyImport(parseBackup(text), 'merge');
    applyImport(parseBackup(text), 'merge');
    const all = transactionService.getAll();
    expect(all).toHaveLength(2);
    expect(all.filter((t) => t.id === a.id)).toHaveLength(1);
  });

  it('maps merged categories with the same name to the existing category', () => {
    const backup = createBackup();
    backup.categories.push({ id: 'other-id', name: 'Pomade', type: 'expense', icon: 'tag', color: '#E6AE54', isDefault: false, createdAt: '2026-12-01T00:00:00.000Z' });
    backup.transactions.push(tx({ id: 'imp1', type: 'expense', amount: 5, date: '2026-12-01', categoryId: 'other-id' }));
    const existing = categoryService.create({ name: 'pomade', type: 'expense', icon: 'tag', color: '#E6AE54' });
    applyImport(parseBackup(serializeBackup(backup)), 'merge');
    expect(transactionService.getById('imp1')?.categoryId).toBe(existing.id);
    expect(categoryService.getAll().filter((c) => c.name.toLowerCase() === 'pomade')).toHaveLength(1);
  });
});

describe('invalid imports never touch existing data', () => {
  it.each([
    ['not json', '{oops'],
    ['wrong app', JSON.stringify({ appName: 'Other' })],
    ['future version', JSON.stringify({ ...createBackup(), backupVersion: 99 })],
    ['bad transaction', JSON.stringify({ ...createBackup(), transactions: [{ id: 'x', amount: -5 }] })],
    ['bad category', JSON.stringify({ ...createBackup(), categories: [{ id: 'x' }] })],
    ['bad settings', JSON.stringify({ ...createBackup(), settings: { currency: 'XXX' } })],
    [
      'dangling category reference',
      JSON.stringify({ ...createBackup(), transactions: [tx({ type: 'income', amount: 1, date: '2026-12-01', categoryId: 'nope' })] }),
    ],
  ])('%s', (_label, text) => {
    transactionService.create(input);
    const before = localStorage.getItem(STORAGE_KEYS.transactions);
    expect(() => applyImport(parseBackup(text), 'replace')).toThrow();
    expect(localStorage.getItem(STORAGE_KEYS.transactions)).toBe(before);
  });
});

describe('CSV export', () => {
  it('escapes commas, quotes and newlines', () => {
    expect(escapeCsv('plain')).toBe('plain');
    expect(escapeCsv('a,b')).toBe('"a,b"');
    expect(escapeCsv('say "hi"')).toBe('"say ""hi"""');
    expect(escapeCsv('line1\nline2')).toBe('"line1\nline2"');
    expect(escapeCsv('=SUM(A1)')).toBe("'=SUM(A1)");
  });

  it('writes a header and one row per transaction', () => {
    const csv = transactionsToCsv(
      [tx({ type: 'expense', amount: 75_000, date: '2026-12-17', description: 'Wax, "strong"', notes: 'two\nlines' })],
      () => 'Shop Supplies',
      'IDR',
    );
    const lines = csv.replace('\ufeff', '').split('\r\n');
    expect(lines[0]).toBe('Date,Type,Description,Category,Amount (IDR),Payment Method,Notes');
    expect(lines[1]).toBe('2026-12-17,Expense,"Wax, ""strong""",Shop Supplies,75000,Cash,"two\nlines"');
  });

  it('uses decimals for USD amounts', () => {
    const csv = transactionsToCsv([tx({ type: 'income', amount: 1250, date: '2026-12-17' })], () => 'Haircut', 'USD');
    expect(csv).toContain(',12.50,');
  });
});
