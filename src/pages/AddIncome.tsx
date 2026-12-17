import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { TransactionForm } from '@/components/transactions/TransactionForm';
import { useSettings } from '@/hooks/useSettings';

export default function AddIncome() {
  const { t } = useSettings();
  const navigate = useNavigate();
  return (
    <div>
      <PageHeader title={t('form.addIncomeTitle')} back />
      <TransactionForm type="income" onSaved={() => navigate('/dashboard', { replace: true })} />
    </div>
  );
}
