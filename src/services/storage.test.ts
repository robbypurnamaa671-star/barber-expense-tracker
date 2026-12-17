import { beforeEach, describe, expect, it } from 'vitest';
import './transactionService';
import './categoryService';
import './settingsService';
import {
  CURRENT_STORAGE_VERSION,
  STORAGE_KEYS,
  StorageError,
  clearApplicationData,
  getItem,
  initializeStorage,
  keepValidRecords,
  setItem,
  setItems,
} from './storage';
import { tx } from './__testutils__';

beforeEach(() => localStorage.clear());

describe('storage', () => {
  it('initializes the schema version on a fresh install', () => {
    expect(initializeStorage()).toEqual({ status: 'ok' });
    expect(getItem(STORAGE_KEYS.storageVersion, 0)).toBe(CURRENT_STORAGE_VERSION);
  });

  it('reports corrupted JSON without replacing it', () => {
    localStorage.setItem(STORAGE_KEYS.transactions, '{not json');
    const result = initializeStorage();
    expect(result.status).toBe('issues');
    expect(localStorage.getItem(STORAGE_KEYS.transactions)).toBe('{not json');
    expect(() => getItem(STORAGE_KEYS.transactions, [])).toThrow(StorageError);
  });

  it('detects damaged records and can keep the valid ones', () => {
    setItem(STORAGE_KEYS.transactions, [tx({ type: 'income', amount: 10, date: '2026-12-01' }), { id: 'bad' }]);
    const result = initializeStorage();
    expect(result.status).toBe('issues');
    if (result.status === 'issues') {
      expect(result.issues[0]).toMatchObject({ kind: 'invalid-records', validCount: 1, invalidCount: 1 });
    }
    expect(keepValidRecords(STORAGE_KEYS.transactions)).toBe(1);
    expect(initializeStorage()).toEqual({ status: 'ok' });
  });

  it('refuses data from a newer app version', () => {
    setItem(STORAGE_KEYS.storageVersion, CURRENT_STORAGE_VERSION + 1);
    expect(initializeStorage().status).toBe('issues');
  });

  it('rolls back multi-key writes on failure', () => {
    setItem(STORAGE_KEYS.shopProfile, { shopName: 'A', ownerName: '' });
    const circular: Record<string, unknown> = {};
    circular.self = circular;
    expect(() =>
      setItems([
        [STORAGE_KEYS.shopProfile, { shopName: 'B', ownerName: '' }],
        [STORAGE_KEYS.settings, circular],
      ]),
    ).toThrow();
    expect(getItem(STORAGE_KEYS.shopProfile, null)).toEqual({ shopName: 'A', ownerName: '' });
  });

  it('clears only this app’s keys', () => {
    localStorage.setItem('other_app', 'keep');
    setItem(STORAGE_KEYS.transactions, []);
    clearApplicationData();
    expect(localStorage.getItem(STORAGE_KEYS.transactions)).toBeNull();
    expect(localStorage.getItem('other_app')).toBe('keep');
  });
});
