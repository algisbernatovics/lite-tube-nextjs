"use client";

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Menu } from 'lucide-react';

export default function Navbar({ onMenuClick }: { onMenuClick?: () => void }) {
  const [query, setQuery] = useState('');
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const router = useRouter();
  const mobileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isMobileSearchOpen) {
      return;
    }

    mobileInputRef.current?.focus();
  }, [isMobileSearchOpen]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedQuery = query.trim();

    if (trimmedQuery) {
      router.push(`/?q=${encodeURIComponent(trimmedQuery)}`);
      setIsMobileSearchOpen(false);
    }
  };

  const handleMobileSearchToggle = () => {
    if (isMobileSearchOpen || query.trim()) {
      setIsMobileSearchOpen((open) => !open);
      return;
    }

    setIsMobileSearchOpen(true);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background">
      <div className="grid h-16 grid-cols-[56px_1fr_56px] items-center gap-4 px-4 md:px-6">
        <div className="flex min-w-0 items-center gap-2">
          <button 
            type="button"
            onClick={onMenuClick}
            className="md:hidden p-2 text-foreground/80 hover:text-foreground transition-colors"
            aria-label="Open navigation menu"
          >
            <Menu className="w-6 h-6" />
          </button>
        </div>

        <div className="flex min-w-0 items-center justify-center">
          <form
            onSubmit={handleSearch}
            className="hidden w-full max-w-[520px] items-center overflow-hidden rounded-full border border-border bg-surface transition-colors focus-within:border-primary focus-within:ring-1 focus-within:ring-primary/20 md:flex"
          >
            <div className="pl-4 pr-2 text-foreground/50">
              <Search className="w-5 h-5" />
            </div>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search..."
              className="min-w-0 flex-1 bg-transparent border-none py-2.5 px-2 text-foreground outline-none placeholder:text-foreground/40"
            />
            <button
              type="submit"
              className="flex min-w-[96px] shrink-0 items-center justify-center border-l border-border bg-surface-hover px-5 py-2.5 font-medium text-foreground/85 transition-colors hover:bg-border hover:text-foreground"
              aria-label="Search"
            >
              Search
            </button>
          </form>
        </div>

        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={handleMobileSearchToggle}
            className="rounded-full p-2 text-foreground/70 transition-colors hover:bg-surface hover:text-foreground md:hidden"
            aria-expanded={isMobileSearchOpen}
            aria-label={isMobileSearchOpen ? 'Close search' : 'Open search'}
          >
            <Search className="w-5 h-5" />
          </button>
        </div>
      </div>

      {isMobileSearchOpen ? (
        <form
          onSubmit={handleSearch}
          className="flex items-center gap-2 border-t border-border px-4 pb-4 md:hidden"
        >
          <div className="flex min-w-0 flex-1 items-center overflow-hidden rounded-full border border-border bg-surface focus-within:border-primary focus-within:ring-1 focus-within:ring-primary/20">
            <div className="pl-4 pr-2 text-foreground/50">
              <Search className="h-5 w-5" />
            </div>
            <input
              ref={mobileInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search..."
              className="min-w-0 flex-1 bg-transparent border-none py-2.5 pr-4 text-foreground outline-none placeholder:text-foreground/40"
            />
          </div>
          <button
            type="submit"
            className="rounded-full bg-surface px-4 py-2.5 font-medium text-foreground transition-colors hover:bg-surface-hover"
            aria-label="Search"
          >
            Go
          </button>
        </form>
      ) : null}
    </header>
  );
}
