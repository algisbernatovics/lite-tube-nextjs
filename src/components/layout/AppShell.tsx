import type { ReactNode } from 'react';
import { Header } from './Header';
import { MobileNav } from './MobileNav';
import { SidebarNav } from './SidebarNav';

export function AppShell({ children }: { children: ReactNode }) {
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
      </div>

      <MobileNav />
    </div>
  );
}
