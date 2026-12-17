import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import type { CurrencyCode, LanguageCode } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FieldError, Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/select';
import { useSettings } from '@/hooks/useSettings';
import { createT } from '@/i18n';
import { errorMessageKey } from '@/services/errorMessages';
import { CURRENCY_LIST, formatCurrency } from '@/utils/currency';
import { toast } from 'sonner';

export function AppLogo({ className = 'size-20' }: { className?: string }) {
  return <img src="./icon.svg" alt="" className={className} draggable={false} />;
}

export default function Onboarding() {
  const { settings, profile, completeOnboarding } = useSettings();
  const navigate = useNavigate();
  const [shopName, setShopName] = useState(profile.shopName);
  const [ownerName, setOwnerName] = useState(profile.ownerName);
  const [currency, setCurrency] = useState<CurrencyCode>(settings.currency);
  const [language, setLanguage] = useState<LanguageCode>(settings.language);
  const [error, setError] = useState(false);
  // Preview the chosen language immediately.
  const t = createT(language);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!shopName.trim()) {
      setError(true);
      return;
    }
    try {
      completeOnboarding({ shopName, ownerName }, { currency, language });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      toast.error(t(errorMessageKey(err)));
    }
  };

  return (
    <div className="mx-auto flex min-h-full max-w-lg flex-col px-5 pb-[calc(24px+env(safe-area-inset-bottom,0px))] pt-[calc(32px+env(safe-area-inset-top,0px))]">
      <div className="flex flex-col items-center text-center">
        <AppLogo />
        <p className="mt-5 text-sm font-medium text-secondary">{t('onboarding.welcome')}</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">{t('app.name')}</h1>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">{t('onboarding.description')}</p>
      </div>

      <form onSubmit={submit} noValidate className="mt-8 flex flex-1 flex-col gap-5">
        <div>
          <Label htmlFor="shop">{t('onboarding.shopName')}</Label>
          <Input
            id="shop"
            value={shopName}
            maxLength={60}
            autoComplete="organization"
            enterKeyHint="next"
            placeholder={t('onboarding.shopNamePlaceholder')}
            onChange={(e) => {
              setShopName(e.target.value);
              setError(false);
            }}
            aria-invalid={error}
          />
          <FieldError>{error && t('onboarding.shopNameRequired')}</FieldError>
        </div>
        <div>
          <Label htmlFor="owner">
            {t('onboarding.ownerName')} <span className="text-muted/70">({t('common.optional')})</span>
          </Label>
          <Input
            id="owner"
            value={ownerName}
            maxLength={60}
            autoComplete="name"
            placeholder={t('onboarding.ownerNamePlaceholder')}
            onChange={(e) => setOwnerName(e.target.value)}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="min-w-0">
            <Label htmlFor="currency">{t('onboarding.currency')}</Label>
            <NativeSelect id="currency" value={currency} onChange={(e) => setCurrency(e.target.value as CurrencyCode)}>
              {CURRENCY_LIST.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} · {c.name}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="min-w-0">
            <Label htmlFor="language">{t('onboarding.language')}</Label>
            <NativeSelect id="language" value={language} onChange={(e) => setLanguage(e.target.value as LanguageCode)}>
              <option value="en">English</option>
              <option value="id">Bahasa Indonesia</option>
            </NativeSelect>
          </div>
        </div>
        <p className="tabular text-center text-[13px] text-muted">{formatCurrency(currency === 'IDR' ? 75000 : 7500, currency)}</p>

        <div className="mt-auto space-y-4 pt-4">
          <div className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4 text-[13px] leading-relaxed text-muted">
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-income" />
            {t('onboarding.offlineNote')}
          </div>
          <Button type="submit" size="lg" className="w-full">
            {t('onboarding.start')}
          </Button>
        </div>
      </form>
    </div>
  );
}
