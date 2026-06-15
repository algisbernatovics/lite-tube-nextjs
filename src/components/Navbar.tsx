"use client";

import { useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search, Menu } from 'lucide-react';
import Brand from '@/components/Brand';

export default function Navbar({ onMenuClick }: { onMenuClick?: () => void }) {
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(() => searchParams.get('q') ?? '');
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
            className="rounded-full p-2 text-muted-foreground transition-colors hover:bg-surface hover:text-foreground md:hidden"
            aria-label="Open navigation menu"
          >
            <Menu className="w-6 h-6" />
          </button>
        </div>

        <div className="flex min-w-0 items-center justify-center">
          <div className="md:hidden">
            <Brand compact />
          </div>
          <form
            onSubmit={handleSearch}
            className="hidden w-full max-w-[560px] items-center overflow-hidden rounded-full border border-border-soft bg-surface/90 shadow-panel transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-ring md:flex"
          >
            <div className="pl-4 pr-2 text-muted">
              <Search className="w-5 h-5" />
            </div>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search videos..."
              className="min-w-0 flex-1 bg-transparent border-none py-2.5 px-2 text-foreground outline-none placeholder:text-muted"
            />
            <button
              type="submit"
              className="flex min-w-[96px] shrink-0 items-center justify-center border-l border-border-soft bg-surface-elevated px-5 py-2.5 font-semibold text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground active:bg-primary-soft"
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
            className="rounded-full p-2 text-muted-foreground transition-colors hover:bg-surface hover:text-foreground md:hidden"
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
          className="flex items-center gap-2 border-t border-border px-4 pb-4 pt-3 md:hidden"
        >
          <div className="flex min-w-0 flex-1 items-center overflow-hidden rounded-full border border-border-soft bg-surface focus-within:border-primary focus-within:ring-2 focus-within:ring-ring">
            <div className="pl-4 pr-2 text-muted">
              <Search className="h-5 w-5" />
            </div>
            <input
              ref={mobileInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search videos..."
              className="min-w-0 flex-1 bg-transparent border-none py-2.5 pr-4 text-foreground outline-none placeholder:text-muted"
            />
          </div>
          <button
            type="submit"
            className="rounded-full bg-primary px-4 py-2.5 font-semibold text-primary-foreground shadow-brand transition-transform hover:scale-[1.02] active:scale-[0.98] motion-reduce:transform-none"
            aria-label="Search"
          >
            Go
          </button>
        </form>
      ) : null}
    </header>
  );
}
