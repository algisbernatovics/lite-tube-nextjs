import { Play } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

export function Brand({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label="LiteTube home"
      className={cn(
        'inline-flex items-center gap-2 rounded-lg transition-opacity duration-[120ms] ease-out hover:opacity-90',
        className
      )}
    >
      <span className="inline-flex size-8 items-center justify-center rounded-md bg-[#E53935] text-white">
        <Play aria-hidden="true" className="size-5 fill-current" strokeWidth={2.5} />
      </span>
      <span className="font-title text-title-lg text-on-surface">LiteTube</span>
    </Link>
  );
}
