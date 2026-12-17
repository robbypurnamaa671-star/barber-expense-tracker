import type { AppSettings, BackupFile, Category, ShopProfile, Transaction } from '@/types';
import { CURRENCIES, toMajor } from '@/utils/currency';
import { isValidCategory, isValidSettings, isValidShopProfile, isValidTransaction } from '@/utils/validation';
import { categoryService } from './categoryService';
import { AppError } from './errors';
import { settingsService } from './settingsService';
import { CURRENT_STORAGE_VERSION, STORAGE_KEYS, setItems } from './storage';
import { sortTransactions, transactionService } from './transactionService';

export const APP_NAME = 'Barber Expense Tracker' as const;
export const BACKUP_VERSION = 1;

export type ImportMode = 'replace' | 'merge';

export function createBackup(now: Date = new Date()): BackupFile {
  return {
    appName: APP_NAME,
    backupVersion: BACKUP_VERSION,
    storageVersion: CURRENT_STORAGE_VERSION,
    exportedAt: now.toISOString(),
    shopProfile: settingsService.getProfile(),
    transactions: transactionService.getAll(),
    categories: categoryService.getAll(),
    settings: settingsService.getSettings(),
  };
}

export function serializeBackup(backup: BackupFile): string {
  return JSON.stringify(backup, null, 2);
}

export function backupFileName(now: Date = new Date(), ext = 'json'): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
  return ext === 'json' ? `barber-backup-${stamp}.json` : `barber-transactions-${stamp}.${ext}`;
}

/**
 * Parses and fully validates a backup file. Nothing in storage is touched here.
 * Throws AppError with a user-facing message key when anything is wrong.
 */
export function parseBackup(text: string): BackupFile {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new AppError('error.backupNotJson');
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) throw new AppError('error.backupInvalid');
  const b = data as Record<string, unknown>;
  if (b.appName !== APP_NAME) throw new AppError('error.backupWrongApp');
  if (typeof b.backupVersion !== 'number') throw new AppError('error.backupInvalid');
  if (b.backupVersion > BACKUP_VERSION || b.backupVersion < 1) throw new AppError('error.backupVersion');
  if (!Array.isArray(b.transactions) || !Array.isArray(b.categories)) throw new AppError('error.backupInvalid');
  if (!isValidShopProfile(b.shopProfile)) throw new AppError('error.backupProfile');
  if (!isValidSettings(b.settings)) throw new AppError('error.backupSettings');
  if (!b.categories.every(isValidCategory)) throw new AppError('error.backupCategories');
  if (!b.transactions.every(isValidTransaction)) throw new AppError('error.backupTransactions');

  const transactions = b.transactions as Transaction[];
  const categories = b.categories as Category[];
  if (new Set(transactions.map((t) => t.id)).size !== transactions.length) throw new AppError('error.backupDuplicates');
  if (new Set(categories.map((c) => c.id)).size !== categories.length) throw new AppError('error.backupDuplicates');
  const catById = new Map(categories.map((c) => [c.id, c]));
  for (const t of transactions) {
    const c = catById.get(t.categoryId);
    if (!c || c.type !== t.type) throw new AppError('error.backupReferences');
  }
  return {
    appName: APP_NAME,
    backupVersion: b.backupVersion,
    storageVersion: typeof b.storageVersion === 'number' ? b.storageVersion : 1,
    exportedAt: typeof b.exportedAt === 'string' ? b.exportedAt : '',
    shopProfile: b.shopProfile as ShopProfile,
    transactions,
    categories,
    settings: b.settings as AppSettings,
  };
}

export interface ImportPlan {
  transactions: Transaction[];
  categories: Category[];
  settings: AppSettings;
  shopProfile: ShopProfile;
  added: number;
  updated: number;
  skipped: number;
}

/** Computes the resulting data without writing it. */
export function planImport(
  backup: BackupFile,
  mode: ImportMode,
  current: { transactions: Transaction[]; categories: Category[]; settings: AppSettings; shopProfile: ShopProfile },
): ImportPlan {
  if (mode === 'replace') {
    return {
      transactions: backup.transactions,
      categories: backup.categories,
      settings: { ...backup.settings, onboardingCompleted: true },
      shopProfile: backup.shopProfile,
      added: backup.transactions.length,
      updated: 0,
      skipped: 0,
    };
  }

  // Merge categories: same id -> keep existing; same name+type under another id -> reuse existing.
  const categories = [...current.categories];
  const remap = new Map<string, string>();
  for (const c of backup.categories) {
    if (categories.some((x) => x.id === c.id)) continue;
    const sameName = categories.find((x) => x.type === c.type && x.name.toLowerCase() === c.name.toLowerCase());
    if (sameName) remap.set(c.id, sameName.id);
    else categories.push(c);
  }

  // Merge transactions by unique id: a newer updatedAt wins, identical ids are never duplicated.
  const byId = new Map(current.transactions.map((t) => [t.id, t]));
  let added = 0;
  let updated = 0;
  let skipped = 0;
  for (const raw of backup.transactions) {
    const t = remap.has(raw.categoryId) ? { ...raw, categoryId: remap.get(raw.categoryId)! } : raw;
    const existing = byId.get(t.id);
    if (!existing) {
      byId.set(t.id, t);
      added++;
    } else if (Date.parse(t.updatedAt) > Date.parse(existing.updatedAt)) {
      byId.set(t.id, t);
      updated++;
    } else {
      skipped++;
    }
  }

  return {
    transactions: [...byId.values()],
    categories,
    settings: current.settings,
    shopProfile: current.shopProfile.shopName ? current.shopProfile : backup.shopProfile,
    added,
    updated,
    skipped,
  };
}

/** Validated import. All keys are written together, or nothing changes. */
export function applyImport(backup: BackupFile, mode: ImportMode, now: Date = new Date()): ImportPlan {
  const current = {
    transactions: transactionService.getAll(),
    categories: categoryService.getAll(),
    settings: settingsService.getSettings(),
    shopProfile: settingsService.getProfile(),
  };
  const plan = planImport(backup, mode, current);
  const meta = { ...settingsService.getBackupMetadata(), lastImportAt: now.toISOString() };
  try {
    setItems([
      [STORAGE_KEYS.transactions, plan.transactions],
      [STORAGE_KEYS.categories, plan.categories],
      [STORAGE_KEYS.settings, plan.settings],
      [STORAGE_KEYS.shopProfile, plan.shopProfile],
      [STORAGE_KEYS.storageVersion, CURRENT_STORAGE_VERSION],
      [STORAGE_KEYS.backupMetadata, meta],
    ]);
  } catch {
    throw new AppError('error.importFailed');
  }
  return plan;
}

export function recordExport(now: Date = new Date()): void {
  try {
    settingsService.saveBackupMetadata({ ...settingsService.getBackupMetadata(), lastExportAt: now.toISOString() });
  } catch {
    /* metadata is informational only */
  }
}

// ----- CSV -----

/** Escapes one CSV field: quotes fields containing comma, quote, CR or LF, and doubles inner quotes. */
export function escapeCsv(value: string): string {
  let v = value;
  // Neutralise spreadsheet formula injection for text cells.
  if (/^[=+\-@\t\r]/.test(v) && !/^-?\d+(\.\d+)?$/.test(v)) v = `'${v}`;
  return /[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

const PAYMENT_LABELS: Record<Transaction['paymentMethod'], string> = {
  cash: 'Cash',
  bank: 'Bank Transfer',
  ewallet: 'E-Wallet',
};

export function transactionsToCsv(
  transactions: Transaction[],
  categoryName: (id: string) => string,
  currency: AppSettings['currency'],
): string {
  const decimals = CURRENCIES[currency].decimals;
  const header = ['Date', 'Type', 'Description', 'Category', `Amount (${currency})`, 'Payment Method', 'Notes'];
  const rows = sortTransactions(transactions, 'oldest').map((t) =>
    [
      t.date,
      t.type === 'income' ? 'Income' : 'Expense',
      t.description,
      categoryName(t.categoryId),
      toMajor(t.amount, currency).toFixed(decimals),
      PAYMENT_LABELS[t.paymentMethod],
      t.notes ?? '',
    ]
      .map(escapeCsv)
      .join(','),
  );
  // BOM so spreadsheet apps detect UTF-8; CRLF per RFC 4180.
  return '\ufeff' + [header.map(escapeCsv).join(','), ...rows].join('\r\n') + '\r\n';
}
