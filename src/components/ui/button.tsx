import { cn } from '@/lib/utils';

type ButtonVariant = 'primary' | 'secondary' | 'soft';
type ButtonSize = 'sm' | 'md';

export function buttonStyles({
  variant = 'secondary',
  size = 'md',
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}) {
  return cn(
    'inline-flex items-center justify-center gap-2 rounded-full font-label font-semibold transition-colors duration-[120ms] ease-out active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50',
    size === 'sm' ? 'px-4 py-1.5 text-label-md' : 'px-6 py-2.5 text-label-lg',
    variant === 'primary' &&
      'bg-primary text-on-primary hover:opacity-90',
    variant === 'secondary' &&
      'border border-outline-variant bg-surface-container text-on-surface hover:bg-surface-high',
    variant === 'soft' &&
      'bg-primary-container text-on-primary-container hover:bg-primary-container/80',
    className
  );
}

export const iconButtonStyles =
  'inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-outline-variant bg-surface-container text-on-surface transition-colors duration-[120ms] ease-out hover:bg-surface-high disabled:pointer-events-none disabled:opacity-50';
