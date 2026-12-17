import { useNavigate, useParams } from 'react-router-dom';
import { FileQuestion } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/layout/PageHeader';
import { TransactionForm } from '@/components/transactions/TransactionForm';
import { useSettings } from '@/hooks/useSettings';
import { useTransactions } from '@/hooks/useTransactions';

export default function EditTransaction() {
  const { id = '' } = useParams();
  const { t } = useSettings();
  const { getById } = useTransactions();
  const navigate = useNavigate();
  const tx = getById(id);

  if (!tx) {
    return (
      <div>
        <PageHeader title={t('form.editTitle')} back="/transactions" />
        <EmptyState
          icon={FileQuestion}
          title={t('detail.notFoundTitle')}
          body={t('detail.notFoundBody')}
          action={<Button className="w-full" onClick={() => navigate('/transactions', { replace: true })}>{t('detail.backToList')}</Button>}
        />
      </div>
    );
  }

  return (
    <div>
      <PageHeader title={t('form.editTitle')} back />
      {/* key resets the form if a different transaction is opened */}
      <TransactionForm key={tx.id} type={tx.type} initial={tx} onSaved={() => navigate(`/transactions/${tx.id}`, { replace: true })} />
    </div>
  );
}
