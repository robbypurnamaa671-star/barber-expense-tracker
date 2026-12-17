import { Lightbulb } from 'lucide-react';
import type { Insight } from '@/services/financeService';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useCategories } from '@/hooks/useCategories';
import { useSettings } from '@/hooks/useSettings';
import { formatPercent } from './MonthlyOverview';

export function useInsightText() {
  const { t, money, date, settings } = useSettings();
  const { nameOf } = useCategories();
  const pct = (v: number) => formatPercent(v, settings.language);
  return (i: Insight): string => {
    switch (i.kind) {
      case 'largestExpenseCategory':
        return t('insight.largestExpenseCategory', { category: nameOf(i.categoryId), percent: pct(i.percentage) });
      case 'incomeVsLastMonth': {
        const change = i.change === null ? '' : `${i.change > 0 ? '+' : ''}${pct(i.change)}`;
        return t(i.direction === 'more' ? 'insight.incomeMore' : i.direction === 'less' ? 'insight.incomeLess' : 'insight.incomeSame', { change });
      }
      case 'expenseRatio':
        return t('insight.expenseRatio', { percent: pct(i.ratio) });
      case 'bestDay':
        return t('insight.bestDay', { date: date(i.date), amount: money(i.total) });
    }
  };
}

export function FinancialInsight({ insights }: { insights: Insight[] }) {
  const { t } = useSettings();
  const text = useInsightText();
  if (!insights.length) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('dashboard.insights')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {insights.map((i) => (
          <div key={i.kind} className="flex gap-3 rounded-xl bg-card-elevated p-3">
            <Lightbulb className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden />
            <p className="text-sm leading-relaxed">{text(i)}</p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
