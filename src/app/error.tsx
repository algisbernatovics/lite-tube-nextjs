'use client';

import { TriangleAlert } from 'lucide-react';
import { buttonStyles } from '@/components/ui/button';

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
      <div className="flex size-16 items-center justify-center rounded-full border border-outline-variant bg-surface-container text-on-surface-variant">
        <TriangleAlert aria-hidden="true" className="size-7" />
      </div>
      <div className="flex max-w-md flex-col gap-1">
        <h1 className="font-headline text-headline-md text-on-surface text-balance">
          Something went wrong
        </h1>
        <p className="font-body text-body-md text-on-surface-variant text-pretty">
          The page could not be loaded. Try again, or return to the trending feed.
        </p>
      </div>
      <button type="button" onClick={reset} className={buttonStyles({ variant: 'primary' })}>
        Try again
      </button>
    </section>
  );
}
