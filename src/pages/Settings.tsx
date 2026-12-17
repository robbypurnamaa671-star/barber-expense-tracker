import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, CloudOff, Database, FlaskConical, Info, ShieldCheck, Tags, Trash2, type LucideIcon } from 'lucide-react';
import { toast } from 'sonner';
import type { CurrencyCode, DateFormat, LanguageCode, ThemeMode } from '@/types';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { FieldError, Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/select';
import { Segmented } from '@/components/ui/segmented';
import { Switch } from '@/components/ui/switch';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { PageHeader } from '@/components/layout/PageHeader';
import { useCategories } from '@/hooks/useCategories';
import { useSettings } from '@/hooks/useSettings';
import { useTransactions } from '@/hooks/useTransactions';
import { errorMessageKey } from '@/services/errorMessages';
import { clearApplicationData } from '@/services/storage';
import { CURRENCIES, CURRENCY_LIST, formatCurrency } from '@/utils/currency';
import { formatDate, todayISO } from '@/utils/date';
import { DEMO_PREFIX, isDemoId, loadDemoData } from '@/dev/seed';
import { cn } from '@/lib/utils';

export const APP_VERSION = __APP_VERSION__;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 px-1 text-[12px] font-semibold uppercase tracking-wider text-muted">{title}</h2>
      <Card className="divide-y divide-border">{children}</Card>
    </section>
  );
}

function NavRow({ Icon, label, hint, onClick, danger }: { Icon: LucideIcon; label: string; hint?: string; onClick: () => void; danger?: boolean }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left active:bg-card-elevated">
      <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-xl', danger ? 'bg-expense/15 text-expense' : 'bg-primary/30 text-income')}>
        <Icon className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn('block text-[15px] font-medium', danger && 'text-expense')}>{label}</span>
        {hint && <span className="block truncate text-[12px] text-muted">{hint}</span>}
      </span>
      <ChevronRight className="size-5 text-muted" />
    </button>
  );
}

export default function Settings() {
  const { t, settings, profile, updateSettings, updateProfile, reload: reloadSettings } = useSettings();
  const { transactions, reload: reloadTx, removeMany } = useTransactions();
  const { reload: reloadCategories } = useCategories();
  const navigate = useNavigate();

  const [shopName, setShopName] = useState(profile.shopName);
  const [ownerName, setOwnerName] = useState(profile.ownerName);
  const [shopError, setShopError] = useState(false);
  const [pendingCurrency, setPendingCurrency] = useState<CurrencyCode | null>(null);
  const [clearOpen, setClearOpen] = useState(false);
  const [clearText, setClearText] = useState('');

  const profileDirty = shopName.trim() !== profile.shopName || ownerName.trim() !== profile.ownerName;
  const demoCount = transactions.filter((tx) => isDemoId(tx.id)).length;
  const showDemo = import.meta.env.DEV || demoCount > 0;

  const safely = (fn: () => void) => {
    try {
      fn();
    } catch (err) {
      toast.error(t(errorMessageKey(err)));
    }
  };

  const saveProfile = () => {
    if (!shopName.trim()) {
      setShopError(true);
      return;
    }
    safely(() => {
      updateProfile({ shopName, ownerName });
      toast.success(t('settings.profileSaved'));
    });
  };

  const requestCurrency = (code: CurrencyCode) => {
    if (code === settings.currency) return;
    if (transactions.length === 0) safely(() => updateSettings({ currency: code }));
    else setPendingCurrency(code);
  };

  const scaleChanges = pendingCurrency && CURRENCIES[pendingCurrency].decimals !== CURRENCIES[settings.currency].decimals;

  const clearAll = () =>
    safely(() => {
      clearApplicationData();
      setClearOpen(false);
      setClearText('');
      reloadTx();
      reloadCategories();
      reloadSettings();
      toast.success(t('settings.cleared'));
      navigate('/onboarding', { replace: true });
    });

  return (
    <div>
      <PageHeader title={t('settings.title')} />
      <div className="space-y-6 px-4">
        <Section title={t('settings.shopProfile')}>
          <div className="space-y-4 p-4">
            <div>
              <Label htmlFor="s-shop">{t('settings.shopName')}</Label>
              <Input
                id="s-shop"
                value={shopName}
                maxLength={60}
                onChange={(e) => {
                  setShopName(e.target.value);
                  setShopError(false);
                }}
                aria-invalid={shopError}
              />
              <FieldError>{shopError && t('onboarding.shopNameRequired')}</FieldError>
            </div>
            <div>
              <Label htmlFor="s-owner">{t('settings.ownerName')}</Label>
              <Input id="s-owner" value={ownerName} maxLength={60} onChange={(e) => setOwnerName(e.target.value)} />
            </div>
            {profileDirty && (
              <Button className="w-full" onClick={saveProfile}>
                {t('common.save')}
              </Button>
            )}
            <div>
              <Label htmlFor="s-currency">{t('settings.currency')}</Label>
              <NativeSelect id="s-currency" value={settings.currency} onChange={(e) => requestCurrency(e.target.value as CurrencyCode)}>
                {CURRENCY_LIST.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} · {c.name}
                  </option>
                ))}
              </NativeSelect>
            </div>
          </div>
        </Section>

        <Section title={t('settings.appearance')}>
          <div className="p-4">
            <Label>{t('settings.theme')}</Label>
            <Segmented<ThemeMode>
              ariaLabel={t('settings.theme')}
              value={settings.theme}
              onChange={(theme) => safely(() => updateSettings({ theme }))}
              options={[
                { value: 'dark', label: t('settings.dark') },
                { value: 'light', label: t('settings.light') },
                { value: 'system', label: t('settings.system') },
              ]}
            />
          </div>
        </Section>

        <Section title={t('settings.preferences')}>
          <div className="space-y-4 p-4">
            <div>
              <Label htmlFor="s-lang">{t('settings.language')}</Label>
              <NativeSelect id="s-lang" value={settings.language} onChange={(e) => safely(() => updateSettings({ language: e.target.value as LanguageCode }))}>
                <option value="en">English</option>
                <option value="id">Bahasa Indonesia</option>
              </NativeSelect>
            </div>
            <div>
              <Label>{t('settings.dateFormat')}</Label>
              <Segmented<DateFormat>
                ariaLabel={t('settings.dateFormat')}
                value={settings.dateFormat}
                onChange={(dateFormat) => safely(() => updateSettings({ dateFormat }))}
                options={[
                  { value: 'long', label: t('settings.dateLong') },
                  { value: 'short', label: t('settings.dateShort') },
                  { value: 'iso', label: t('settings.dateIso') },
                ]}
              />
              <p className="mt-1.5 text-[12px] text-muted">{formatDate(todayISO(), settings.dateFormat, settings.language)}</p>
            </div>
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p id="s-dec" className="text-[15px] font-medium">{t('settings.showDecimals')}</p>
                <p className="text-[12px] text-muted">
                  {t('settings.showDecimalsHint')} ·{' '}
                  {t('settings.currencyFormatting', {
                    example: formatCurrency(CURRENCIES[settings.currency].decimals ? 123456 : 75000, settings.currency, {
                      showDecimals: settings.showCurrencyDecimals,
                    }),
                  })}
                </p>
              </div>
              <Switch
                aria-labelledby="s-dec"
                checked={settings.showCurrencyDecimals}
                onCheckedChange={(v) => safely(() => updateSettings({ showCurrencyDecimals: v }))}
              />
            </div>
          </div>
        </Section>

        <Section title={t('settings.dataManagement')}>
          <NavRow Icon={Database} label={t('settings.backup')} hint={t('settings.backupHint')} onClick={() => navigate('/backup')} />
          <NavRow Icon={Tags} label={t('settings.manageCategories')} hint={t('settings.manageCategoriesHint')} onClick={() => navigate('/categories')} />
          <NavRow Icon={Trash2} label={t('settings.clearAll')} hint={t('settings.clearAllHint')} danger onClick={() => setClearOpen(true)} />
        </Section>

        {showDemo && (
          <Section title={t('settings.demo')}>
            <div className="space-y-3 p-4">
              <div className="flex gap-3 text-[13px] text-muted">
                <FlaskConical className="size-5 shrink-0 text-warning" />
                {t('settings.demoHint')}
              </div>
              {import.meta.env.DEV && (
                <Button
                  variant="secondary"
                  className="w-full"
                  onClick={() =>
                    safely(() => {
                      loadDemoData();
                      reloadTx();
                      toast.success(t('settings.demoAdded'));
                    })
                  }
                >
                  {t('settings.demoAdd')}
                </Button>
              )}
              {demoCount > 0 && (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() =>
                    safely(() => {
                      const ids = new Set(transactions.filter((tx) => tx.id.startsWith(DEMO_PREFIX)).map((tx) => tx.id));
                      const n = removeMany(ids);
                      toast.success(t('settings.demoRemoved', { count: n }));
                    })
                  }
                >
                  {t('settings.demoRemove')} ({demoCount})
                </Button>
              )}
            </div>
          </Section>
        )}

        <Section title={t('settings.sync')}>
          <div className="flex gap-3 p-4">
            <CloudOff className="size-5 shrink-0 text-muted" />
            <div>
              <p className="flex items-center gap-2 text-[15px] font-medium">
                {t('settings.sync')}
                <span className="rounded-full bg-warning/15 px-2 py-0.5 text-[11px] font-semibold text-warning">{t('settings.syncSoon')}</span>
              </p>
              <p className="mt-1 text-[13px] leading-relaxed text-muted">{t('settings.syncBody')}</p>
            </div>
          </div>
        </Section>

        <Section title={t('settings.about')}>
          <div className="space-y-4 p-4 text-[13px] leading-relaxed text-muted">
            <div className="flex items-center justify-between text-[15px] text-foreground">
              <span className="font-medium">{t('app.name')}</span>
              <span className="tabular text-muted">
                {t('settings.version')} {APP_VERSION}
              </span>
            </div>
            <p className="flex gap-3">
              <Info className="size-5 shrink-0 text-secondary" />
              {t('settings.offline')}
            </p>
            <p className="flex gap-3">
              <ShieldCheck className="size-5 shrink-0 text-income" />
              {t('settings.privacy')}
            </p>
            <p className="flex gap-3">
              <ShieldCheck className="size-5 shrink-0 text-warning" />
              {t('settings.privacyLimit')}
            </p>
            <p className="text-center italic">{t('app.tagline')}</p>
          </div>
        </Section>
      </div>

      <ConfirmDialog
        open={!!pendingCurrency}
        onOpenChange={(o) => !o && setPendingCurrency(null)}
        title={t('settings.currencyChangeTitle')}
        description={
          <>
            {t('settings.currencyChangeBody')}
            {scaleChanges && pendingCurrency && (
              <span className="mt-2 block text-warning">
                {t('settings.currencyChangeScale', {
                  from: settings.currency,
                  to: pendingCurrency,
                  before: formatCurrency(75000, settings.currency),
                  after: formatCurrency(75000, pendingCurrency),
                })}
              </span>
            )}
          </>
        }
        confirmLabel={t('common.confirm')}
        onConfirm={() => {
          if (pendingCurrency) safely(() => updateSettings({ currency: pendingCurrency }));
          setPendingCurrency(null);
        }}
      />

      <ConfirmDialog
        open={clearOpen}
        onOpenChange={(o) => {
          setClearOpen(o);
          if (!o) setClearText('');
        }}
        title={t('settings.clearTitle')}
        description={t('settings.clearBody', { count: transactions.length })}
        confirmLabel={t('settings.clearAll')}
        destructive
        confirmDisabled={clearText.trim().toUpperCase() !== t('settings.clearConfirmWord')}
        onConfirm={clearAll}
      >
        <Label htmlFor="clear-confirm">{t('settings.clearConfirmLabel')}</Label>
        <Input id="clear-confirm" value={clearText} autoComplete="off" autoCapitalize="characters" onChange={(e) => setClearText(e.target.value)} />
      </ConfirmDialog>
    </div>
  );
}
