"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Menu } from 'lucide-react';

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
    <header className="h-16 border-b border-border bg-background flex items-center justify-between px-4 sticky top-0 z-50">
      <div className="flex items-center gap-4">
        <button 
          onClick={onMenuClick}
          className="md:hidden p-2 text-foreground/80 hover:text-foreground transition-colors"
          title="Menu"
        >
          <Menu className="w-6 h-6" />
        </button>
      </div>

      <form 
        onSubmit={handleSearch} 
        className="flex flex-1 max-w-[600px] items-center bg-surface border border-border rounded-full overflow-hidden focus-within:border-primary transition-colors focus-within:ring-1 focus-within:ring-primary/20 ml-2"
      >
        <div className="pl-4 pr-2 text-foreground/50 hidden sm:block">
          <Search className="w-5 h-5" />
        </div>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search..."
          className="flex-1 min-w-0 bg-transparent border-none outline-none py-2 px-4 sm:px-2 text-foreground placeholder:text-foreground/40"
        />
        <button 
          type="submit" 
          className="px-4 sm:px-5 py-2 bg-surface-hover hover:bg-border transition-colors border-l border-border shrink-0 flex items-center justify-center min-w-[60px]"
          aria-label="Search"
        >
          <span className="hidden sm:inline">Search</span>
          <Search className="w-5 h-5 sm:hidden" />
        </button>
      </form>

      <div className="w-10 shrink-0"></div> {/* Placeholder for right side items */}
    </header>
  );
}
