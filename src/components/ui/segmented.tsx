import { cn } from '@/lib/utils';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

/** Accessible segmented control (radio group). */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
  ariaLabel,
  size = 'default',
}: {
  value: T;
  onChange: (v: T) => void;
  options: SegmentOption<T>[];
  className?: string;
  ariaLabel: string;
  size?: 'default' | 'sm';
}) {
  return (
    <div role="radiogroup" aria-label={ariaLabel} className={cn('flex gap-1 rounded-xl border border-border bg-input p-1', className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              'flex-1 truncate rounded-lg px-2 font-medium transition-colors',
              size === 'sm' ? 'h-9 text-[13px]' : 'h-10 text-sm',
              active ? 'bg-primary text-primary-foreground' : 'text-muted hover:text-foreground',
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
