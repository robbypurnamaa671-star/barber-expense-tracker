import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowDownLeft, ArrowUpRight, Scale, Settings, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/common/EmptyState';
import { SummaryCard } from '@/components/dashboard/SummaryCard';
import { MonthlyOverview } from '@/components/dashboard/MonthlyOverview';
import { RecentTransactions } from '@/components/dashboard/RecentTransactions';
import { FinancialInsight } from '@/components/dashboard/FinancialInsight';
import { AddSheet } from '@/components/layout/AddSheet';
import { useSettings } from '@/hooks/useSettings';
import { useTransactions } from '@/hooks/useTransactions';
import { useNow } from '@/hooks/useNow';
import { getDailyExpenses, getDailyIncome, getDailyNet, getDashboardInsights, getTotals } from '@/services/financeService';
import { currentMonthRange, formatLongToday, greetingKey, localeFor, todayISO } from '@/utils/date';

export default function Dashboard() {
  const { t, profile, settings } = useSettings();
  const { transactions } = useTransactions();
  const navigate = useNavigate();
  const now = useNow();
  const [addOpen, setAddOpen] = useState(false);
  const today = todayISO(now);

  const data = useMemo(
    () => ({
      income: getDailyIncome(transactions, today),
      expenses: getDailyExpenses(transactions, today),
      net: getDailyNet(transactions, today),
      month: getTotals(transactions, currentMonthRange(now)),
      insights: getDashboardInsights(transactions, now),
      recent: transactions.slice(0, 5),
    }),
    // `now` changes each minute; recompute only when the day changes.
    [transactions, today],
  );

  const monthLabel = new Intl.DateTimeFormat(localeFor(settings.language), { month: 'long', year: 'numeric' }).format(now);
  const isEmpty = transactions.length === 0;

  return (
    <div>
      <header className="pt-safe">
        <div className="flex items-start justify-between gap-3 px-4 pb-2 pt-5">
          <div className="min-w-0">
            <p className="text-sm text-muted">{t(`greeting.${greetingKey(now)}`)}</p>
            <h1 className="truncate text-2xl font-bold tracking-tight">{profile.shopName || t('app.name')}</h1>
            <p className="text-[13px] text-muted">{formatLongToday(now, settings.language)}</p>
          </div>
          <Link
            to="/settings"
            aria-label={t('dashboard.settings')}
            className="flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-card"
          >
            <Settings className="size-5" />
          </Link>
        </div>
      </header>

      <div className="space-y-4 px-4 pt-3">
        <section aria-label={t('dashboard.today')} className="space-y-3">
          <SummaryCard label={t('dashboard.todayNet')} amount={data.net} tone="net" Icon={Scale} large />
          <div className="grid grid-cols-2 gap-3">
            <SummaryCard label={t('dashboard.todayIncome')} amount={data.income} tone="income" Icon={ArrowDownLeft} />
            <SummaryCard label={t('dashboard.todayExpenses')} amount={data.expenses} tone="expense" Icon={ArrowUpRight} />
          </div>
        </section>

        <div className="grid grid-cols-2 gap-3">
          <Button variant="income" size="lg" className="h-auto min-h-14 whitespace-normal px-3 py-2 text-center leading-tight" onClick={() => navigate('/add-income')}>
            <ArrowDownLeft />
            {t('add.income')}
          </Button>
          <Button variant="expense" size="lg" className="h-auto min-h-14 whitespace-normal px-3 py-2 text-center leading-tight" onClick={() => navigate('/add-expense')}>
            <ArrowUpRight />
            {t('add.expense')}
          </Button>
        </div>

        {isEmpty ? (
          <Card>
            <EmptyState
              icon={Wallet}
              title={t('dashboard.emptyTitle')}
              body={t('dashboard.emptyBody')}
              action={
                <Button className="w-full" onClick={() => setAddOpen(true)}>
                  {t('dashboard.addTransaction')}
                </Button>
              }
            />
          </Card>
        ) : (
          <>
            <MonthlyOverview totals={data.month} monthLabel={monthLabel} />
            <RecentTransactions transactions={data.recent} />
            <FinancialInsight insights={data.insights} />
          </>
        )}
      </div>
      <AddSheet open={addOpen} onOpenChange={setAddOpen} />
    </div>
  );
}
