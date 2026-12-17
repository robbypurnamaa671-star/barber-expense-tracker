import { cn } from '@/lib/utils';

export function Switch({
  checked,
  onCheckedChange,
  id,
  ...rest
}: { checked: boolean; onCheckedChange: (v: boolean) => void; id?: string; 'aria-label'?: string; 'aria-labelledby'?: string }) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        'relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors',
        checked ? 'bg-secondary' : 'bg-border',
      )}
      {...rest}
    >
      <span className={cn('inline-block size-5 rounded-full bg-white shadow transition-transform', checked ? 'translate-x-6' : 'translate-x-1')} />
    </button>
  );
}
