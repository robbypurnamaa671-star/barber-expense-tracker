import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { useSettings } from '@/hooks/useSettings';

export function PageHeader({
  title,
  subtitle,
  back,
  actions,
}: {
  title: string;
  subtitle?: string;
  /** true = history back, string = navigate to that route. */
  back?: boolean | string;
  actions?: ReactNode;
}) {
  const navigate = useNavigate();
  const { t } = useSettings();
  const goBack = () => {
    if (typeof back === 'string') navigate(back);
    else if (window.history.state?.idx > 0) navigate(-1);
    else navigate('/dashboard', { replace: true });
  };
  return (
    <header className="sticky top-0 z-30 bg-background/95 pt-safe backdrop-blur">
      <div className="flex min-h-16 items-center gap-2 px-4">
        {back && (
          <button
            type="button"
            onClick={goBack}
            aria-label={t('common.back')}
            className="-ml-2 flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-card-elevated"
          >
            <ChevronLeft className="size-6" />
          </button>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-bold tracking-tight">{title}</h1>
          {subtitle && <p className="truncate text-[13px] text-muted">{subtitle}</p>}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
      </div>
    </header>
  );
}
