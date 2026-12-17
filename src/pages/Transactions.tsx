import { useMemo, useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Inbox, SearchX } from 'lucide-react';
import type { TransactionType } from '@/types';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingState } from '@/components/common/LoadingState';
import { PageHeader } from '@/components/layout/PageHeader';
import { TransactionFilter } from '@/components/transactions/TransactionFilter';
import { TransactionItem } from '@/components/transactions/TransactionItem';
import { AddSheet } from '@/components/layout/AddSheet';
import { useCategories } from '@/hooks/useCategories';
import { useSettings } from '@/hooks/useSettings';
import { useTransactions } from '@/hooks/useTransactions';
import { getTotals } from '@/services/financeService';
import { EMPTY_FILTERS, filterTransactions, type TransactionFilters } from '@/utils/transactionFilter';
import { isValidISODate } from '@/utils/date';
import { cn } from '@/lib/utils';

/** Filters live in the URL so they survive opening a transaction and coming back. */
function readFilters(p: URLSearchParams): TransactionFilters {
  const type = p.get('type');
  const sort = p.get('sort');
  const from = p.get('from') ?? '';
  const to = p.get('to') ?? '';
  return {
    query: p.get('q') ?? '',
    type: type === 'income' || type === 'expense' ? (type as TransactionType) : 'all',
    categoryId: p.get('cat') ?? '',
    from: isValidISODate(from) ? from : '',
    to: isValidISODate(to) ? to : '',
    sort: sort === 'oldest' ? 'oldest' : 'newest',
  };
}

function writeFilters(f: TransactionFilters): URLSearchParams {
  const p = new URLSearchParams();
  if (f.query) p.set('q', f.query);
  if (f.type !== 'all') p.set('type', f.type);
  if (f.categoryId) p.set('cat', f.categoryId);
  if (f.from) p.set('from', f.from);
  if (f.to) p.set('to', f.to);
  if (f.sort !== 'newest') p.set('sort', f.sort);
  return p;
}

export default function Transactions() {
  const { t, money } = useSettings();
  const { transactions } = useTransactions();
  const { nameOf } = useCategories();
  const [params, setParams] = useSearchParams();
  const [addOpen, setAddOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const filters = useMemo(() => readFilters(params), [params]);

  // Let the first frame paint before filtering long lists.
  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const filtered = useMemo(
    () => filterTransactions(transactions, filters, (id) => nameOf(id)),
    [transactions, filters, nameOf],
  );
  const totals = useMemo(() => getTotals(filtered), [filtered]);
  const setFilters = (f: TransactionFilters) => setParams(writeFilters(f), { replace: true });
  const hasAny = transactions.length > 0;

  return (
    <div>
      <PageHeader title={t('tx.title')} subtitle={hasAny ? t('tx.showing', { count: filtered.length }) : undefined} />
      <div className="space-y-4 px-4">
        {hasAny && <TransactionFilter filters={filters} onChange={setFilters} />}

        {hasAny && (
          <Card className="grid grid-cols-3 divide-x divide-border py-3 text-center">
            {[
              { label: t('tx.totalIncome'), value: totals.income, cls: 'text-income' },
              { label: t('tx.totalExpenses'), value: totals.expenses, cls: 'text-expense' },
              { label: t('tx.totalNet'), value: totals.net, cls: totals.net < 0 ? 'text-expense' : 'text-foreground' },
            ].map((x) => (
              <div key={x.label} className="min-w-0 px-2">
                <p className="text-[12px] text-muted">{x.label}</p>
                <p className={cn('tabular truncate text-sm font-semibold', x.cls)}>{money(x.value, { compact: Math.abs(x.value) >= 100_000_000 })}</p>
              </div>
            ))}
          </Card>
        )}

        {!ready ? (
          <LoadingState label={t('common.loading')} />
        ) : !hasAny ? (
          <Card>
            <EmptyState
              icon={Inbox}
              title={t('tx.emptyTitle')}
              body={t('tx.emptyBody')}
              action={
                <Button className="w-full" onClick={() => setAddOpen(true)}>
                  {t('dashboard.addTransaction')}
                </Button>
              }
            />
          </Card>
        ) : filtered.length === 0 ? (
          <Card>
            <EmptyState
              icon={SearchX}
              title={t('tx.noResultsTitle')}
              body={t('tx.noResultsBody')}
              action={
                <Button variant="outline" className="w-full" onClick={() => setFilters(EMPTY_FILTERS)}>
                  {t('tx.clearFilters')}
                </Button>
              }
            />
          </Card>
        ) : (
          <Card className="px-1 py-2">
            {filtered.map((tx) => (
              <TransactionItem key={tx.id} tx={tx} />
            ))}
          </Card>
        )}
      </div>
      <AddSheet open={addOpen} onOpenChange={setAddOpen} />
    </div>
  );
}
