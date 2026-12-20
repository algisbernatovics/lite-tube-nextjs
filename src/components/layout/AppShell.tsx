import Link from 'next/link';
import type { ReactNode } from 'react';
import { CookieSettingsButton } from '@/components/analytics/CookieSettingsButton';
import { Header } from './Header';
import { MobileNav } from './MobileNav';
import { SidebarNav } from './SidebarNav';

export function AppShell({ children }: { children: ReactNode }) {
  const analyticsConfigured = Boolean(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID);

  return (
    <div className="flex min-h-screen w-full">
      <SidebarNav />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <main
          id="main-content"
          className="flex-1 px-4 py-6 pb-24 md:px-6 lg:px-7 lg:py-7 md:pb-7"
        >
          {children}
        </main>
        <footer className="border-t border-outline-variant px-4 py-5 text-body-sm text-on-surface-variant md:px-6 lg:px-7">
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-x-5 gap-y-2"
          >
            <Link href="/about" className="hover:text-primary hover:underline">
              About
            </Link>
            <Link href="/privacy" className="hover:text-primary hover:underline">
              Privacy
            </Link>
            {analyticsConfigured ? (
              <CookieSettingsButton className="hover:text-primary hover:underline" />
            ) : null}
            <a
              href="https://github.com/algisbernatovics/lite-tube-nextjs"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-primary hover:underline"
            >
              GitHub
            </a>
          </nav>
        </footer>
      </div>

      <MobileNav />
    </div>
  );
}
