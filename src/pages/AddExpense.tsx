import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { TransactionForm } from '@/components/transactions/TransactionForm';
import { useSettings } from '@/hooks/useSettings';

export default function AddExpense() {
  const { t } = useSettings();
  const navigate = useNavigate();
  return (
    <div>
      <PageHeader title={t('form.addExpenseTitle')} back />
      <TransactionForm type="expense" onSaved={() => navigate('/dashboard', { replace: true })} />
    </div>
  );
}
