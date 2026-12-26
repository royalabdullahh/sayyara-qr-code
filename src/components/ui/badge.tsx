import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils/cn';
import type { ComponentProps } from 'react';

const badge = cva(
  'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold',
  {
    variants: {
      tone: {
        gold: 'bg-gold-500 text-navy-900',
        navy: 'bg-navy-900 text-white',
        soft: 'bg-surface text-navy-700',
        success: 'bg-success/15 text-[#0f7a3d]',
        danger: 'bg-danger/10 text-danger',
      },
    },
    defaultVariants: { tone: 'soft' },
  },
);

export function Badge({
  className,
  tone,
  ...props
}: ComponentProps<'span'> & VariantProps<typeof badge>) {
  return <span className={cn(badge({ tone }), className)} {...props} />;
}
