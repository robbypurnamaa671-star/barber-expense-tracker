import { useNavigate } from 'react-router-dom';
import { ArrowDownLeft, ArrowUpRight, ChevronRight } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useSettings } from '@/hooks/useSettings';

/** Bottom sheet that lets the user choose between adding income or an expense. */
export function AddSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const navigate = useNavigate();
  const { t } = useSettings();
  const go = (path: string) => {
    onOpenChange(false);
    navigate(path);
  };
  const options = [
    { path: '/add-income', label: t('add.income'), hint: t('add.incomeHint'), Icon: ArrowDownLeft, tone: 'text-income bg-income/15' },
    { path: '/add-expense', label: t('add.expense'), hint: t('add.expenseHint'), Icon: ArrowUpRight, tone: 'text-expense bg-expense/15' },
  ];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('add.title')}</DialogTitle>
          <DialogDescription>{t('add.subtitle')}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          {options.map(({ path, label, hint, Icon, tone }) => (
            <button
              key={path}
              type="button"
              onClick={() => go(path)}
              className="flex w-full items-center gap-4 rounded-2xl border border-border bg-card-elevated p-4 text-left active:bg-border"
            >
              <span className={`flex size-12 items-center justify-center rounded-xl ${tone}`}>
                <Icon className="size-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-base font-semibold">{label}</span>
                <span className="block text-[13px] text-muted">{hint}</span>
              </span>
              <ChevronRight className="size-5 text-muted" />
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
