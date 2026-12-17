import { useMemo, useState } from 'react';
import { ChartColumn, TrendingDown, TrendingUp, Minus } from 'lucide-react';
import type { DateRange } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/layout/PageHeader';
import { FinancialSummary } from '@/components/reports/FinancialSummary';
import { IncomeExpenseChart } from '@/components/reports/IncomeExpenseChart';
import { ExpenseBreakdown } from '@/components/reports/ExpenseBreakdown';
import { formatPercent } from '@/components/dashboard/MonthlyOverview';
import { useCategories } from '@/hooks/useCategories';
import { useSettings } from '@/hooks/useSettings';
import { useTransactions } from '@/hooks/useTransactions';
import { useNow } from '@/hooks/useNow';
import {
  getAverageDailyExpenses,
  getAverageDailyIncome,
  getExpensesByCategory,
  getHighestExpenseCategory,
  getHighestIncomeDay,
  getIncomeByCategory,
  getIncomeExpenseSeries,
  getLowestIncomeDay,
  getPreviousMonthComparison,
  getTotals,
} from '@/services/financeService';
import {
  currentMonthRange,
  currentWeekRange,
  currentYearRange,
  isValidISODate,
  previousMonthRange,
  todayISO,
} from '@/utils/date';
import { cn } from '@/lib/utils';

type Preset = 'week' | 'month' | 'lastMonth' | 'year' | 'custom';

function Change({ value, inverse = false }: { value: number | null; inverse?: boolean }) {
  const { t, settings } = useSettings();
  if (value === null) return <span className="text-sm text-muted">{t('common.na')}</span>;
  const up = value > 0;
  const good = inverse ? !up : up;
  const Icon = value === 0 ? Minus : up ? TrendingUp : TrendingDown;
  return (
    <span className={cn('inline-flex items-center gap-1 text-sm font-semibold', value === 0 ? 'text-muted' : good ? 'text-income' : 'text-expense')}>
      <Icon className="size-4" aria-hidden />
      {up ? '+' : ''}
      {formatPercent(value, settings.language, 1)}
    </span>
  );
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-3">
      <span className="text-sm text-muted">{label}</span>
      <span className="min-w-0 text-right text-sm font-semibold">{children}</span>
    </div>
  );
}

export default function Reports() {
  const { t, money, date } = useSettings();
  const { transactions } = useTransactions();
  const { nameOf } = useCategories();
  const now = useNow();
  const [preset, setPreset] = useState<Preset>('month');
  const [custom, setCustom] = useState<DateRange>(() => ({ start: currentMonthRange().start, end: todayISO() }));

  const customValid = isValidISODate(custom.start) && isValidISODate(custom.end) && custom.start <= custom.end;
  const today = todayISO(now);

  const range: DateRange | null = useMemo(() => {
    switch (preset) {
      case 'week':
        return currentWeekRange(now);
      case 'month':
        return currentMonthRange(now);
      case 'lastMonth':
        return previousMonthRange(now);
      case 'year':
        return currentYearRange(now);
      case 'custom':
        return customValid ? custom : null;
    }
  }, [preset, custom, customValid, today]);

  const report = useMemo(() => {
    if (!range) return null;
    const totals = getTotals(transactions, range);
    const highestCat = getHighestExpenseCategory(transactions, range);
    return {
      totals,
      series: getIncomeExpenseSeries(transactions, range),
      expenses: getExpensesByCategory(transactions, range),
      income: getIncomeByCategory(transactions, range),
      highestDay: getHighestIncomeDay(transactions, range),
      lowestDay: getLowestIncomeDay(transactions, range),
      highestCat,
      avgIncome: getAverageDailyIncome(transactions, range, now),
      avgExpenses: getAverageDailyExpenses(transactions, range, now),
      comparison: getPreviousMonthComparison(transactions, now),
      count: transactions.filter((tx) => tx.date >= range.start && tx.date <= range.end).length,
    };
  }, [transactions, range, today]);

  const presets: { value: Preset; label: string }[] = [
    { value: 'week', label: t('reports.thisWeek') },
    { value: 'month', label: t('reports.thisMonth') },
    { value: 'lastMonth', label: t('reports.lastMonth') },
    { value: 'year', label: t('reports.thisYear') },
    { value: 'custom', label: t('reports.custom') },
  ];

  if (transactions.length === 0) {
    return (
      <div>
        <PageHeader title={t('reports.title')} />
        <div className="px-4">
          <Card>
            <EmptyState icon={ChartColumn} title={t('reports.emptyTitle')} body={t('reports.emptyBody')} />
          </Card>
        </div>
      </div>
    );
  }

  const rangeLabel = range ? `${date(range.start)} – ${date(range.end)}` : undefined;
  const cmp = report?.comparison;

  return (
    <div>
      <PageHeader title={t('reports.title')} subtitle={rangeLabel} />
      <div className="space-y-4 px-4">
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" role="radiogroup" aria-label={t('reports.title')}>
          {presets.map((p) => (
            <button
              key={p.value}
              type="button"
              role="radio"
              aria-checked={preset === p.value}
              onClick={() => setPreset(p.value)}
              className={cn(
                'h-10 shrink-0 rounded-full border px-4 text-[13px] font-medium',
                preset === p.value ? 'border-secondary bg-primary text-primary-foreground' : 'border-border bg-card text-muted',
              )}
            >
              {p.label}
            </button>
          ))}
        </div>

        {preset === 'custom' && (
          <Card className="p-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="min-w-0">
                <Label htmlFor="r-from">{t('tx.from')}</Label>
                <Input id="r-from" type="date" value={custom.start} onChange={(e) => setCustom({ ...custom, start: e.target.value })} />
              </div>
              <div className="min-w-0">
                <Label htmlFor="r-to">{t('tx.to')}</Label>
                <Input id="r-to" type="date" value={custom.end} onChange={(e) => setCustom({ ...custom, end: e.target.value })} />
              </div>
            </div>
            {!customValid && <p className="mt-2 text-[13px] text-expense">{t('reports.rangeInvalid')}</p>}
          </Card>
        )}

        {report && (
          <>
            <FinancialSummary totals={report.totals} />
            <IncomeExpenseChart points={report.series.points} granularity={report.series.granularity} />
            <ExpenseBreakdown data={report.expenses} type="expense" total={report.totals.expenses} />
            <ExpenseBreakdown data={report.income} type="income" total={report.totals.income} />

            <Card>
              <CardHeader>
                <CardTitle>{t('reports.insights')}</CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-border py-1">
                <Stat label={t('reports.highestIncomeDay')}>
                  {report.highestDay ? (
                    <>
                      {date(report.highestDay.date)} · <span className="text-income">{money(report.highestDay.total)}</span>
                    </>
                  ) : (
                    <span className="font-normal text-muted">{t('reports.notEnough')}</span>
                  )}
                </Stat>
                <Stat label={t('reports.lowestIncomeDay')}>
                  {report.lowestDay ? (
                    <>
                      {date(report.lowestDay.date)} · <span className="text-income">{money(report.lowestDay.total)}</span>
                    </>
                  ) : (
                    <span className="font-normal text-muted">{t('reports.notEnough')}</span>
                  )}
                </Stat>
                <Stat label={t('reports.highestExpenseCategory')}>
                  {report.highestCat ? (
                    <>
                      {nameOf(report.highestCat.categoryId)} · <span className="text-expense">{money(report.highestCat.total)}</span>
                    </>
                  ) : (
                    <span className="font-normal text-muted">{t('reports.notEnough')}</span>
                  )}
                </Stat>
                <Stat label={t('reports.avgDailyIncome')}>
                  {report.avgIncome !== null && report.totals.income > 0 ? money(Math.round(report.avgIncome)) : <span className="font-normal text-muted">{t('reports.notEnough')}</span>}
                </Stat>
                <Stat label={t('reports.avgDailyExpenses')}>
                  {report.avgExpenses !== null && report.totals.expenses > 0 ? money(Math.round(report.avgExpenses)) : <span className="font-normal text-muted">{t('reports.notEnough')}</span>}
                </Stat>
              </CardContent>
            </Card>

            {cmp && (
              <Card>
                <CardHeader>
                  <CardTitle>{t('reports.thisMonth')}</CardTitle>
                  <span className="text-[12px] text-muted">{t('reports.vsPrevMonth')}</span>
                </CardHeader>
                <CardContent className="divide-y divide-border py-1">
                  <Stat label={t('reports.prevMonthIncome')}>
                    <span className="mr-2 font-normal text-muted">
                      {money(cmp.current.income)} / {money(cmp.previous.income)}
                    </span>
                    <Change value={cmp.incomeChange} />
                  </Stat>
                  <Stat label={t('reports.prevMonthExpenses')}>
                    <span className="mr-2 font-normal text-muted">
                      {money(cmp.current.expenses)} / {money(cmp.previous.expenses)}
                    </span>
                    <Change value={cmp.expenseChange} inverse />
                  </Stat>
                  <Stat label={t('reports.prevMonthNet')}>
                    <span className={cmp.netDifference < 0 ? 'text-expense' : 'text-income'}>{money(cmp.netDifference, { signed: true })}</span>
                  </Stat>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>
    </div>
  );
}
