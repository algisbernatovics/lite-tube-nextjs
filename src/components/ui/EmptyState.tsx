import type { ReactNode } from 'react';

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <section className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
      <div className="flex size-16 items-center justify-center rounded-full border border-outline-variant bg-surface-container text-on-surface-variant">
        {icon}
      </div>
      <div className="flex max-w-md flex-col gap-1">
        <h2 className="font-headline text-headline-md text-on-surface text-balance">{title}</h2>
        <p className="font-body text-body-md text-on-surface-variant text-pretty">{description}</p>
      </div>
      {action}
    </section>
  );
}
