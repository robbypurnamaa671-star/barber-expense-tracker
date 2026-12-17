import type { LucideIcon } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { useSettings } from '@/hooks/useSettings';
import { cn } from '@/lib/utils';

export function SummaryCard({
  label,
  amount,
  tone,
  Icon,
  className,
  large = false,
}: {
  label: string;
  amount: number;
  tone: 'income' | 'expense' | 'net';
  Icon: LucideIcon;
  className?: string;
  large?: boolean;
}) {
  const { money } = useSettings();
  const color = tone === 'income' ? 'text-income' : tone === 'expense' ? 'text-expense' : amount < 0 ? 'text-expense' : 'text-foreground';
  const iconBg = tone === 'income' ? 'bg-income/15 text-income' : tone === 'expense' ? 'bg-expense/15 text-expense' : 'bg-primary/40 text-income';
  return (
    <Card className={cn('min-w-0 p-4', className)}>
      <div className="flex items-center gap-2">
        <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-lg', iconBg)}>
          <Icon className="size-[18px]" aria-hidden />
        </span>
        <span className="line-clamp-2 text-[13px] font-medium leading-tight text-muted">{label}</span>
      </div>
      <p className={cn('tabular mt-3 truncate font-bold tracking-tight', large ? 'text-3xl' : 'text-xl', color)}>
        {money(amount)}
      </p>
    </Card>
  );
}
