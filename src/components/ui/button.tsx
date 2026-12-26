import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from '@/components/ui/slot';
import { cn } from '@/lib/utils/cn';
import type { ComponentProps } from 'react';

const button = cva(
  [
    'inline-flex items-center justify-center gap-2 rounded-full font-semibold',
    'whitespace-nowrap transition-all duration-150 ease-[var(--ease-out-soft)]',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500',
    'disabled:pointer-events-none disabled:opacity-50',
    'active:scale-[.98]',
    // Arrows and chevrons inside a button flip with the writing direction.
    '[&_svg]:size-[1.15em] [&_svg]:shrink-0',
  ],
  {
    variants: {
      variant: {
        primary: 'bg-gold-500 text-navy-900 shadow-[0_4px_14px_-4px_rgb(245_212_88_/_0.6)] hover:bg-gold-600',
        secondary: 'bg-navy-900 text-white hover:bg-navy-700',
        outline: 'border border-line bg-white text-navy-900 hover:bg-surface',
        ghost: 'text-navy-900 hover:bg-surface',
        onDark: 'bg-white/10 text-white backdrop-blur hover:bg-white/20',
        danger: 'bg-danger text-white hover:brightness-95',
        link: 'text-navy-600 underline-offset-4 hover:underline',
      },
      size: {
        sm: 'h-10 px-4 text-sm',
        md: 'h-12 px-6 text-[15px]',
        lg: 'h-14 px-8 text-base',
        icon: 'size-11',
      },
      block: { true: 'w-full', false: '' },
    },
    defaultVariants: { variant: 'primary', size: 'md', block: false },
  },
);

export type ButtonProps = ComponentProps<'button'> &
  VariantProps<typeof button> & {
    /** Render as the child element — use for a Link that looks like a button. */
    asChild?: boolean;
  };

export function Button({
  className,
  variant,
  size,
  block,
  asChild = false,
  type,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : 'button';
  return (
    <Comp
      // A button inside a form defaults to "submit" and causes surprise
      // submissions; be explicit unless the caller says otherwise.
      type={asChild ? undefined : (type ?? 'button')}
      className={cn(button({ variant, size, block }), className)}
      {...props}
    />
  );
}

export { button as buttonVariants };
