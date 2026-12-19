'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Brand } from './Brand';
import { NAV_ITEMS, isNavItemActive } from './nav-items';

export function SidebarNav() {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col border-r border-outline-variant bg-surface-low md:flex">
      <div className="flex h-16 items-center border-b border-outline-variant px-6">
        <Brand />
      </div>

      <nav aria-label="Primary navigation" className="flex flex-1 flex-col gap-1 p-4">
        {NAV_ITEMS.map((item) => {
          const active = isNavItemActive(pathname, item.href);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex items-center gap-4 rounded-md px-4 py-2.5 font-label text-label-lg transition-colors duration-[120ms] ease-out',
                active
                  ? 'bg-primary-container text-on-primary-container'
                  : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
              )}
            >
              <Icon
                aria-hidden="true"
                className="size-5"
                fill={active && item.fillWhenActive ? 'currentColor' : 'none'}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
