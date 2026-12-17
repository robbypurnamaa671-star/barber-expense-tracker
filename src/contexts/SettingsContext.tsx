import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { AppSettings, ShopProfile } from '@/types';
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { settingsService } from '@/services/settingsService';
import { createT, type TFunction } from '@/i18n';
import { formatCurrency } from '@/utils/currency';
import { formatDate } from '@/utils/date';

export interface SettingsContextValue {
  settings: AppSettings;
  profile: ShopProfile;
  t: TFunction;
  /** Formats stored integer amounts with the selected currency. */
  money: (amount: number, opts?: { compact?: boolean; signed?: boolean }) => string;
  date: (iso: string) => string;
  updateSettings: (patch: Partial<AppSettings>) => void;
  updateProfile: (profile: ShopProfile) => void;
  completeOnboarding: (profile: ShopProfile, patch: Partial<AppSettings>) => void;
  reload: () => void;
}

export const SettingsContext = createContext<SettingsContextValue | null>(null);

function applyTheme(theme: AppSettings['theme']) {
  const root = document.documentElement;
  const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? true;
  const dark = theme === 'dark' || (theme === 'system' && prefersDark);
  root.classList.toggle('dark', dark);
  root.classList.toggle('light', !dark);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#101512' : '#f4f6f3');
  // Android status/navigation bar icons: light icons on the dark theme, dark icons on the light theme.
  if (Capacitor.isNativePlatform()) {
    SystemBars.setStyle({ style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => {});
  }
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(() => settingsService.getSettings());
  const [profile, setProfile] = useState<ShopProfile>(() => settingsService.getProfile());

  useEffect(() => {
    applyTheme(settings.theme);
    if (settings.theme !== 'system') return;
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    const listener = () => applyTheme('system');
    mq?.addEventListener('change', listener);
    return () => mq?.removeEventListener('change', listener);
  }, [settings.theme]);

  useEffect(() => {
    document.documentElement.lang = settings.language;
  }, [settings.language]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    const next = { ...settingsService.getSettings(), ...patch };
    settingsService.saveSettings(next);
    setSettings(next);
  }, []);

  const updateProfile = useCallback((next: ShopProfile) => {
    settingsService.saveProfile(next);
    setProfile(settingsService.getProfile());
  }, []);

  const completeOnboarding = useCallback((p: ShopProfile, patch: Partial<AppSettings>) => {
    settingsService.saveProfile(p);
    const next = { ...settingsService.getSettings(), ...patch, onboardingCompleted: true };
    settingsService.saveSettings(next);
    setProfile(settingsService.getProfile());
    setSettings(next);
  }, []);

  const reload = useCallback(() => {
    setSettings(settingsService.getSettings());
    setProfile(settingsService.getProfile());
  }, []);

  const value = useMemo<SettingsContextValue>(() => {
    const t = createT(settings.language);
    return {
      settings,
      profile,
      t,
      money: (amount, opts) =>
        formatCurrency(amount, settings.currency, { showDecimals: settings.showCurrencyDecimals, ...opts }),
      date: (iso) => formatDate(iso, settings.dateFormat, settings.language),
      updateSettings,
      updateProfile,
      completeOnboarding,
      reload,
    };
  }, [settings, profile, updateSettings, updateProfile, completeOnboarding, reload]);

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}
