'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { NAV_ITEMS, isNavItemActive } from './nav-items';

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-outline-variant bg-surface-low/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      {NAV_ITEMS.map((item) => {
        const active = isNavItemActive(pathname, item.href);
        const Icon = item.icon;

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex flex-col items-center gap-1 px-2 py-2.5 font-label text-label-md transition-colors duration-[120ms] ease-out',
              active ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface'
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
  );
}
