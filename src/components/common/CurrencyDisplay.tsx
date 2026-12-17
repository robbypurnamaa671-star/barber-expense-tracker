import { cn } from '@/lib/utils';
import { useSettings } from '@/hooks/useSettings';

export function CurrencyDisplay({
  amount,
  tone = 'neutral',
  signed = false,
  compact = false,
  className,
}: {
  amount: number;
  tone?: 'income' | 'expense' | 'neutral' | 'auto';
  signed?: boolean;
  compact?: boolean;
  className?: string;
}) {
  const { money } = useSettings();
  const resolved = tone === 'auto' ? (amount < 0 ? 'expense' : amount > 0 ? 'income' : 'neutral') : tone;
  return (
    <span
      className={cn(
        'tabular whitespace-nowrap',
        resolved === 'income' && 'text-income',
        resolved === 'expense' && 'text-expense',
        className,
      )}
    >
      {money(amount, { signed, compact })}
    </span>
  );
}
