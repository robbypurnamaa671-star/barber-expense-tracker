/**
 * Centralized LocalStorage layer. This is the ONLY module that touches window.localStorage.
 * Keeping it isolated makes a later move to IndexedDB or Capacitor SQLite a local change.
 */

export const STORAGE_KEYS = {
  settings: 'barber_app_settings',
  shopProfile: 'barber_shop_profile',
  transactions: 'barber_transactions',
  categories: 'barber_categories',
  storageVersion: 'barber_storage_version',
  backupMetadata: 'barber_backup_metadata',
} as const;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

export const CURRENT_STORAGE_VERSION = 1;

export type StorageErrorCode = 'unavailable' | 'quota' | 'corrupted' | 'unknown';

export class StorageError extends Error {
  readonly code: StorageErrorCode;
  readonly key?: string;
  constructor(code: StorageErrorCode, message: string, key?: string) {
    super(message);
    this.name = 'StorageError';
    this.code = code;
    this.key = key;
  }
}

function getStore(): Storage {
  try {
    const s = globalThis.localStorage;
    if (!s) throw new Error('missing');
    return s;
  } catch {
    throw new StorageError('unavailable', 'Device storage is not available.');
  }
}

function isQuotaError(err: unknown): boolean {
  if (!(err instanceof DOMException)) return false;
  return (
    err.code === 22 ||
    err.code === 1014 ||
    err.name === 'QuotaExceededError' ||
    err.name === 'NS_ERROR_DOM_QUOTA_REACHED'
  );
}

export function isStorageAvailable(): boolean {
  try {
    const s = getStore();
    const probe = '__barber_probe__';
    s.setItem(probe, '1');
    s.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

/** Returns the raw string for a key, or null when it does not exist. */
export function getRaw(key: StorageKey): string | null {
  return getStore().getItem(key);
}

/**
 * Reads and parses a JSON value. Returns `fallback` when the key does not exist.
 * Throws StorageError('corrupted') when the stored text is not valid JSON — callers
 * must NOT silently overwrite it.
 */
export function getItem<T>(key: StorageKey, fallback: T): T {
  const raw = getStore().getItem(key);
  if (raw === null) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    throw new StorageError('corrupted', `Stored data for "${key}" could not be read.`, key);
  }
}

export function setItem<T>(key: StorageKey, value: T): void {
  const store = getStore();
  let text: string;
  try {
    text = JSON.stringify(value);
  } catch {
    throw new StorageError('unknown', 'Data could not be prepared for saving.', key);
  }
  try {
    store.setItem(key, text);
  } catch (err) {
    if (isQuotaError(err)) {
      throw new StorageError('quota', 'Device storage is full. Export a backup and free up space.', key);
    }
    throw new StorageError('unknown', 'Data could not be saved.', key);
  }
}

/**
 * Writes several keys as one unit. If any write fails, previously written keys are
 * restored to their earlier values so storage is never left half-updated.
 */
export function setItems(entries: Array<[StorageKey, unknown]>): void {
  const store = getStore();
  const previous = entries.map(([key]) => [key, store.getItem(key)] as const);
  try {
    for (const [key, value] of entries) setItem(key, value);
  } catch (err) {
    for (const [key, raw] of previous) {
      try {
        if (raw === null) store.removeItem(key);
        else store.setItem(key, raw);
      } catch {
        /* best effort rollback */
      }
    }
    throw err;
  }
}

export function removeItem(key: StorageKey): void {
  getStore().removeItem(key);
}

/** Removes every key this app owns. Other origins' data is never touched. */
export function clearApplicationData(): void {
  const store = getStore();
  for (const key of Object.values(STORAGE_KEYS)) store.removeItem(key);
}

export interface StorageIssue {
  key: StorageKey;
  kind: 'unparseable' | 'invalid-shape' | 'invalid-records';
  message: string;
  /** For arrays: how many records passed / failed validation. */
  validCount?: number;
  invalidCount?: number;
}

type Validator = (value: unknown) => boolean;

/** Record-level validators are registered by services to avoid circular imports. */
const recordValidators: Partial<Record<StorageKey, Validator>> = {};
const objectValidators: Partial<Record<StorageKey, Validator>> = {};

export function registerRecordValidator(key: StorageKey, fn: Validator): void {
  recordValidators[key] = fn;
}

export function registerObjectValidator(key: StorageKey, fn: Validator): void {
  objectValidators[key] = fn;
}

/** Checks every stored key without modifying anything. */
export function validateStoredData(): StorageIssue[] {
  const store = getStore();
  const issues: StorageIssue[] = [];
  for (const key of Object.values(STORAGE_KEYS)) {
    const raw = store.getItem(key);
    if (raw === null) continue;
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      issues.push({ key, kind: 'unparseable', message: 'This section of your data is damaged and cannot be read.' });
      continue;
    }
    const recordFn = recordValidators[key];
    if (recordFn) {
      if (!Array.isArray(parsed)) {
        issues.push({ key, kind: 'invalid-shape', message: 'This section has an unexpected format.' });
        continue;
      }
      const invalidCount = parsed.filter((r) => !recordFn(r)).length;
      if (invalidCount > 0) {
        issues.push({
          key,
          kind: 'invalid-records',
          message: `${invalidCount} record(s) are damaged.`,
          validCount: parsed.length - invalidCount,
          invalidCount,
        });
      }
      continue;
    }
    const objectFn = objectValidators[key];
    if (objectFn && !objectFn(parsed)) {
      issues.push({ key, kind: 'invalid-shape', message: 'This section has an unexpected format.' });
    }
  }
  return issues;
}

/** Keeps only valid records of an array key. Used by the recovery screen after the user exports raw data. */
export function keepValidRecords(key: StorageKey): number {
  const fn = recordValidators[key];
  if (!fn) return 0;
  const parsed = getItem<unknown[]>(key, []);
  if (!Array.isArray(parsed)) throw new StorageError('corrupted', 'Unexpected format.', key);
  const valid = parsed.filter((r) => fn(r));
  setItem(key, valid);
  return parsed.length - valid.length;
}

/** Snapshot of all raw strings, for the recovery export. Nothing is parsed or changed. */
export function exportRawData(): Record<string, string | null> {
  const store = getStore();
  const out: Record<string, string | null> = {};
  for (const key of Object.values(STORAGE_KEYS)) out[key] = store.getItem(key);
  return out;
}

type Migration = (fromVersion: number) => void;

/**
 * Ordered migrations. Entry N upgrades data from version N to N+1.
 * Version 1 is the first schema, so there are none yet.
 */
const MIGRATIONS: Record<number, Migration> = {};

export function getStoredVersion(): number | null {
  const v = getItem<unknown>(STORAGE_KEYS.storageVersion, null);
  return typeof v === 'number' && Number.isInteger(v) ? v : null;
}

export function migrateStorage(): void {
  let version = getStoredVersion() ?? CURRENT_STORAGE_VERSION;
  if (version > CURRENT_STORAGE_VERSION) {
    throw new StorageError(
      'corrupted',
      'This data was saved by a newer version of the app. Please update the app.',
      STORAGE_KEYS.storageVersion,
    );
  }
  while (version < CURRENT_STORAGE_VERSION) {
    const step = MIGRATIONS[version];
    if (!step) throw new StorageError('unknown', `No migration from version ${version}.`);
    step(version);
    version += 1;
    setItem(STORAGE_KEYS.storageVersion, version);
  }
}

export type InitResult =
  | { status: 'ok' }
  | { status: 'unavailable' }
  | { status: 'issues'; issues: StorageIssue[] };

/**
 * Runs at startup: checks availability, runs migrations and validates data.
 * Never replaces existing data with empty values.
 */
export function initializeStorage(): InitResult {
  if (!isStorageAvailable()) return { status: 'unavailable' };
  let issues = validateStoredData();
  if (issues.some((i) => i.key === STORAGE_KEYS.storageVersion)) return { status: 'issues', issues };
  try {
    if (getStoredVersion() === null) setItem(STORAGE_KEYS.storageVersion, CURRENT_STORAGE_VERSION);
    migrateStorage();
  } catch (err) {
    const message = err instanceof StorageError ? err.message : 'Data upgrade failed.';
    return { status: 'issues', issues: [{ key: STORAGE_KEYS.storageVersion, kind: 'invalid-shape', message }] };
  }
  issues = validateStoredData();
  return issues.length ? { status: 'issues', issues } : { status: 'ok' };
}
