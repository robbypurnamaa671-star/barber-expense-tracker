import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { FileQuestion, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/layout/PageHeader';
import { TransactionDetails } from '@/components/transactions/TransactionDetails';
import { useCategories } from '@/hooks/useCategories';
import { useSettings } from '@/hooks/useSettings';
import { useTransactions } from '@/hooks/useTransactions';
import { errorMessageKey } from '@/services/errorMessages';

export default function TransactionDetail() {
  const { id = '' } = useParams();
  const { t, money } = useSettings();
  const { getById, remove } = useTransactions();
  const { nameOf } = useCategories();
  const navigate = useNavigate();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const tx = getById(id);

  if (!tx) {
    return (
      <div>
        <PageHeader title={t('detail.title')} back="/transactions" />
        <EmptyState
          icon={FileQuestion}
          title={t('detail.notFoundTitle')}
          body={t('detail.notFoundBody')}
          action={
            <Button className="w-full" onClick={() => navigate('/transactions', { replace: true })}>
              {t('detail.backToList')}
            </Button>
          }
        />
      </div>
    );
  }

  const handleDelete = () => {
    try {
      remove(tx.id);
      setConfirmOpen(false);
      toast.success(t('detail.deleted'));
      navigate('/transactions', { replace: true });
    } catch (err) {
      toast.error(t(errorMessageKey(err)));
    }
  };

  return (
    <div>
      <PageHeader title={t('detail.title')} back />
      <div className="space-y-4 px-4">
        <TransactionDetails tx={tx} />
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" size="lg" onClick={() => navigate(`/transactions/${tx.id}/edit`)}>
            <Pencil />
            {t('common.edit')}
          </Button>
          <Button variant="expense" size="lg" onClick={() => setConfirmOpen(true)}>
            <Trash2 />
            {t('common.delete')}
          </Button>
        </div>
      </div>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={t('detail.deleteTitle')}
        description={t('detail.deleteBody', { amount: money(tx.amount), category: nameOf(tx.categoryId) })}
        confirmLabel={t('common.delete')}
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
