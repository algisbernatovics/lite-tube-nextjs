"use client";

import { Suspense } from "react";
import { useEffect, useState } from "react";
import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";

function SidebarFallback() {
  return (
    <aside className="hidden h-full w-64 shrink-0 border-r border-border bg-surface/95 md:block" />
  );
}

function NavbarFallback() {
  return <header className="h-16 shrink-0 border-b border-border bg-background" />;
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!isMobileMenuOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMobileMenuOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMobileMenuOpen]);

  return (
    <div className="flex h-full w-full overflow-hidden">
      <Suspense fallback={<SidebarFallback />}>
        <Sidebar isMobileOpen={isMobileMenuOpen} onClose={() => setIsMobileMenuOpen(false)} />
      </Suspense>

      {isMobileMenuOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          className="fixed inset-0 z-30 bg-overlay backdrop-blur-sm transition-opacity md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <Suspense fallback={<NavbarFallback />}>
          <Navbar onMenuClick={() => setIsMobileMenuOpen(true)} />
        </Suspense>

        <main id="main-content" className="relative flex-1 overflow-y-auto bg-transparent p-4 pb-8 md:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
