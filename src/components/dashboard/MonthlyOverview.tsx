import type { Totals } from '@/services/financeService';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useSettings } from '@/hooks/useSettings';
import { cn } from '@/lib/utils';

export function formatPercent(value: number, lang: string, digits = 0): string {
  return new Intl.NumberFormat(lang === 'id' ? 'id-ID' : 'en-US', { maximumFractionDigits: digits }).format(value) + '%';
}

export function MonthlyOverview({ totals, monthLabel }: { totals: Totals; monthLabel: string }) {
  const { t, money, settings } = useSettings();
  const ratio = totals.expenseRatio;
  const barWidth = ratio === null ? 0 : Math.min(100, ratio);
  const ratioColor = ratio === null ? 'bg-border' : ratio > 80 ? 'bg-expense' : ratio > 50 ? 'bg-warning' : 'bg-income';
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('dashboard.thisMonth')}</CardTitle>
        <span className="text-[13px] text-muted">{monthLabel}</span>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="min-w-0">
            <p className="text-[13px] text-muted">{t('dashboard.monthlyIncome')}</p>
            <p className="tabular truncate text-lg font-semibold text-income">{money(totals.income)}</p>
          </div>
          <div className="min-w-0">
            <p className="text-[13px] text-muted">{t('dashboard.monthlyExpenses')}</p>
            <p className="tabular truncate text-lg font-semibold text-expense">{money(totals.expenses)}</p>
          </div>
        </div>
        <div className="rounded-xl bg-card-elevated p-3">
          <p className="text-[13px] text-muted">{t('dashboard.monthlyNet')}</p>
          <p className={cn('tabular truncate text-2xl font-bold', totals.net < 0 ? 'text-expense' : 'text-foreground')}>
            {money(totals.net)}
          </p>
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between text-[13px]">
            <span className="text-muted">{t('dashboard.expenseRatio')}</span>
            <span className="tabular font-semibold">{ratio === null ? t('common.na') : formatPercent(ratio, settings.language, 1)}</span>
          </div>
          <div
            className="h-2 overflow-hidden rounded-full bg-border"
            role="progressbar"
            aria-label={t('dashboard.expenseRatio')}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={ratio === null ? undefined : Math.round(barWidth)}
          >
            <div className={cn('h-full rounded-full', ratioColor)} style={{ width: `${barWidth}%` }} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
