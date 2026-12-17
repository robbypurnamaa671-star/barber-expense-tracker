import { ArrowDownLeft, ArrowUpRight, Percent, Scale } from 'lucide-react';
import type { Totals } from '@/services/financeService';
import { Card } from '@/components/ui/card';
import { useSettings } from '@/hooks/useSettings';
import { formatPercent } from '@/components/dashboard/MonthlyOverview';
import { cn } from '@/lib/utils';

export function FinancialSummary({ totals }: { totals: Totals }) {
  const { t, money, settings } = useSettings();
  const items = [
    { label: t('reports.totalIncome'), value: money(totals.income), cls: 'text-income', Icon: ArrowDownLeft, bg: 'bg-income/15 text-income' },
    { label: t('reports.totalExpenses'), value: money(totals.expenses), cls: 'text-expense', Icon: ArrowUpRight, bg: 'bg-expense/15 text-expense' },
    { label: t('reports.estimatedNet'), value: money(totals.net), cls: totals.net < 0 ? 'text-expense' : 'text-foreground', Icon: Scale, bg: 'bg-primary/40 text-income' },
    {
      label: t('reports.expenseRatio'),
      value: totals.expenseRatio === null ? t('common.na') : formatPercent(totals.expenseRatio, settings.language, 1),
      cls: 'text-foreground',
      Icon: Percent,
      bg: 'bg-warning/15 text-warning',
    },
  ];
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-3">
        {items.map(({ label, value, cls, Icon, bg }) => (
          <Card key={label} className="min-w-0 p-4">
            <div className="flex items-center gap-2">
              <span className={cn('flex size-7 shrink-0 items-center justify-center rounded-lg', bg)}>
                <Icon className="size-4" aria-hidden />
              </span>
              <span className="truncate text-[12px] font-medium text-muted">{label}</span>
            </div>
            <p className={cn('tabular mt-2 truncate text-lg font-bold', cls)}>{value}</p>
          </Card>
        ))}
      </div>
      <p className="px-1 text-[12px] leading-relaxed text-muted">{t('reports.netNote')}</p>
    </div>
  );
}
