import type { ReactNode } from 'react';
import type { Transaction } from '@/types';
import { Card } from '@/components/ui/card';
import { CategoryIcon } from '@/components/common/CategoryIcon';
import { useCategories } from '@/hooks/useCategories';
import { useSettings } from '@/hooks/useSettings';
import { formatDateTime } from '@/utils/date';
import { cn } from '@/lib/utils';

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3.5">
      <dt className="shrink-0 text-sm text-muted">{label}</dt>
      <dd className="min-w-0 text-right text-[15px] font-medium [overflow-wrap:anywhere]">{children}</dd>
    </div>
  );
}

export function TransactionDetails({ tx }: { tx: Transaction }) {
  const { t, money, date, settings } = useSettings();
  const { getCategory, nameOf } = useCategories();
  const category = getCategory(tx.categoryId);
  const isIncome = tx.type === 'income';
  return (
    <div className="space-y-4">
      <Card className="flex flex-col items-center px-4 py-7 text-center">
        <CategoryIcon category={category} size="lg" />
        <span
          className={cn(
            'mt-4 rounded-full px-3 py-1 text-[12px] font-semibold uppercase tracking-wide',
            isIncome ? 'bg-income/15 text-income' : 'bg-expense/15 text-expense',
          )}
        >
          {t(isIncome ? 'common.income' : 'common.expense')}
        </span>
        <p className={cn('tabular mt-3 text-4xl font-bold tracking-tight', isIncome ? 'text-income' : 'text-expense')}>
          {isIncome ? '+' : '−'}
          {money(tx.amount)}
        </p>
        <p className="mt-2 text-[15px] text-muted">{tx.description || t('detail.noDescription')}</p>
      </Card>

      <Card className="px-4">
        <dl className="divide-y divide-border">
          <Row label={t('detail.type')}>{t(isIncome ? 'common.income' : 'common.expense')}</Row>
          <Row label={t('detail.amount')}>{money(tx.amount)}</Row>
          <Row label={t('detail.category')}>{nameOf(category)}</Row>
          <Row label={t('detail.description')}>
            {tx.description || <span className="text-muted">{t('detail.noDescription')}</span>}
          </Row>
          <Row label={t('detail.date')}>{date(tx.date)}</Row>
          <Row label={t('detail.payment')}>{t(`payment.${tx.paymentMethod}`)}</Row>
          <Row label={t('detail.notes')}>
            {tx.notes ? <span className="whitespace-pre-wrap">{tx.notes}</span> : <span className="text-muted">{t('detail.noNotes')}</span>}
          </Row>
          <Row label={t('detail.created')}>{formatDateTime(tx.createdAt, settings.language)}</Row>
          <Row label={t('detail.updated')}>{formatDateTime(tx.updatedAt, settings.language)}</Row>
        </dl>
      </Card>
    </div>
  );
}
