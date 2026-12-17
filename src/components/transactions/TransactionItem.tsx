import { Link } from 'react-router-dom';
import type { Transaction } from '@/types';
import { CategoryIcon } from '@/components/common/CategoryIcon';
import { useCategories } from '@/hooks/useCategories';
import { useSettings } from '@/hooks/useSettings';
import { relativeDayLabel } from '@/utils/date';
import { cn } from '@/lib/utils';

export function TransactionItem({ tx, className }: { tx: Transaction; className?: string }) {
  const { getCategory, nameOf } = useCategories();
  const { t, money, date } = useSettings();
  const category = getCategory(tx.categoryId);
  const categoryName = nameOf(category);
  const rel = relativeDayLabel(tx.date);
  const dateLabel = rel ? t(rel === 'today' ? 'common.today' : 'common.yesterday') : date(tx.date);
  const isIncome = tx.type === 'income';
  return (
    <Link
      to={`/transactions/${tx.id}`}
      className={cn('flex min-h-16 items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors active:bg-card-elevated hover:bg-card-elevated', className)}
    >
      <CategoryIcon category={category} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-medium">{tx.description || categoryName}</p>
        <p className="truncate text-[13px] text-muted">
          {tx.description ? `${categoryName} · ` : ''}
          {dateLabel}
        </p>
      </div>
      <div className="text-right">
        <p className={cn('tabular whitespace-nowrap text-[15px] font-semibold', isIncome ? 'text-income' : 'text-expense')}>
          {isIncome ? '+' : '−'}
          {money(tx.amount)}
        </p>
        <p className="text-[11px] uppercase tracking-wide text-muted">{t(isIncome ? 'common.income' : 'common.expense')}</p>
      </div>
    </Link>
  );
}
