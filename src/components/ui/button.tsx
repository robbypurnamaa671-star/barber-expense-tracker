import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-[15px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-5 [&_svg]:shrink-0 select-none',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-hover',
        income: 'bg-income/15 text-income hover:bg-income/25 active:bg-income/25',
        expense: 'bg-expense/15 text-expense hover:bg-expense/25 active:bg-expense/25',
        destructive: 'bg-expense text-white hover:bg-expense/90 active:bg-expense/90',
        outline: 'border border-border bg-transparent text-foreground hover:bg-card-elevated active:bg-card-elevated',
        secondary: 'bg-card-elevated text-foreground hover:bg-border active:bg-border',
        ghost: 'text-foreground hover:bg-card-elevated active:bg-card-elevated',
        link: 'text-secondary underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-12 px-5',
        sm: 'h-10 px-3 text-sm',
        lg: 'h-14 px-6 text-base',
        icon: 'size-11',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, asChild = false, type, ...props }, ref) => {
  const Comp = asChild ? Slot : 'button';
  return (
    <Comp
      className={cn(buttonVariants({ variant, size, className }))}
      ref={ref}
      {...(asChild ? {} : { type: type ?? 'button' })}
      {...props}
    />
  );
});
Button.displayName = 'Button';

export { Button, buttonVariants };
