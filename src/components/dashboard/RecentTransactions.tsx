import { Link } from 'react-router-dom';
import type { Transaction } from '@/types';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { TransactionItem } from '@/components/transactions/TransactionItem';
import { useSettings } from '@/hooks/useSettings';

export function RecentTransactions({ transactions }: { transactions: Transaction[] }) {
  const { t } = useSettings();
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('dashboard.recent')}</CardTitle>
        <Link to="/transactions" className="flex min-h-11 items-center text-[13px] font-semibold text-income">
          {t('common.seeAll')}
        </Link>
      </CardHeader>
      <div className="px-1 pb-2">
        {transactions.map((tx) => (
          <TransactionItem key={tx.id} tx={tx} />
        ))}
      </div>
    </Card>
  );
}
