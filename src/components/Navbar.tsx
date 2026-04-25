"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Menu } from 'lucide-react';
import Brand from '@/components/Brand';

export default function Navbar({ onMenuClick }: { onMenuClick?: () => void }) {
  const [query, setQuery] = useState('');
  const router = useRouter();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      router.push(`/?q=${encodeURIComponent(query.trim())}`);
    }
  };

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background">
      <div className="grid h-16 grid-cols-[56px_1fr] items-center gap-3 px-4 md:grid-cols-[56px_1fr_56px] md:px-6">
        <div className="flex items-center">
          <button 
            onClick={onMenuClick}
            className="md:hidden p-2 text-foreground/80 hover:text-foreground transition-colors"
            title="Menu"
          >
            <Menu className="w-6 h-6" />
          </button>
        </div>

        <div className="flex min-w-0 items-center justify-center gap-4">
          <div className="hidden md:block md:w-[160px]" />
          <Brand compact />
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
            onClick={() => {
              if (query.trim()) {
                router.push(`/?q=${encodeURIComponent(query.trim())}`);
              }
            }}
            className="rounded-full p-2 text-foreground/70 transition-colors hover:bg-surface hover:text-foreground md:hidden"
            aria-label="Search"
          >
            <Search className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
}
