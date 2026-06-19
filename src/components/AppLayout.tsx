"use client";

import { Suspense, useEffect, useState } from "react";
import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import { FavoritesProvider } from "@/lib/favorites-context";

function NavbarFallback() {
  return <header className="sticky top-0 z-50 h-16 border-b border-border bg-background" />;
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!isMobileMenuOpen) {
      return;
    }

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMobileMenuOpen(false);
      }
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [isMobileMenuOpen]);

  return (
    <FavoritesProvider>
      <div className="flex h-full w-full overflow-hidden">
        <Sidebar
          isMobileOpen={isMobileMenuOpen}
          onClose={() => setIsMobileMenuOpen(false)}
        />

        {isMobileMenuOpen ? (
          <button
            type="button"
            aria-label="Close navigation menu"
            className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm transition-opacity md:hidden"
            onClick={() => setIsMobileMenuOpen(false)}
          />
        ) : null}

        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <Suspense fallback={<NavbarFallback />}>
            <Navbar onMenuClick={() => setIsMobileMenuOpen(true)} />
          </Suspense>

          <main className="relative flex-1 overflow-y-auto bg-background p-4 pb-24 md:p-6">
            {children}
          </main>
        </div>
      </div>
    </FavoritesProvider>
  );
}
