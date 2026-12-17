import type { AppSettings, BackupMetadata, ShopProfile } from '@/types';
import { isValidSettings, isValidShopProfile } from '@/utils/validation';
import { STORAGE_KEYS, getItem, registerObjectValidator, setItem } from './storage';

registerObjectValidator(STORAGE_KEYS.settings, isValidSettings);
registerObjectValidator(STORAGE_KEYS.shopProfile, isValidShopProfile);

export const DEFAULT_SETTINGS: AppSettings = {
  currency: 'IDR',
  language: 'en',
  theme: 'dark',
  dateFormat: 'long',
  showCurrencyDecimals: true,
  onboardingCompleted: false,
};

export const DEFAULT_PROFILE: ShopProfile = { shopName: '', ownerName: '' };

export const settingsService = {
  getSettings(): AppSettings {
    const stored = getItem<Partial<AppSettings> | null>(STORAGE_KEYS.settings, null);
    // Merge so settings added in later versions get their defaults.
    return stored ? { ...DEFAULT_SETTINGS, ...stored } : { ...DEFAULT_SETTINGS };
  },
  saveSettings(settings: AppSettings): void {
    setItem(STORAGE_KEYS.settings, settings);
  },
  getProfile(): ShopProfile {
    const stored = getItem<Partial<ShopProfile> | null>(STORAGE_KEYS.shopProfile, null);
    return stored ? { ...DEFAULT_PROFILE, ...stored } : { ...DEFAULT_PROFILE };
  },
  saveProfile(profile: ShopProfile): void {
    setItem(STORAGE_KEYS.shopProfile, { shopName: profile.shopName.trim(), ownerName: profile.ownerName.trim() });
  },
  getBackupMetadata(): BackupMetadata {
    const m = getItem<BackupMetadata | null>(STORAGE_KEYS.backupMetadata, null);
    return m && typeof m === 'object' ? m : {};
  },
  saveBackupMetadata(meta: BackupMetadata): void {
    setItem(STORAGE_KEYS.backupMetadata, meta);
  },
};
