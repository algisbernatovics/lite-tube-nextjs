"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Menu } from 'lucide-react';

export default function Navbar() {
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
        <button className="md:hidden p-2 text-foreground/80 hover:text-foreground">
          <Menu className="w-6 h-6" />
        </button>
      </div>

      <form 
        onSubmit={handleSearch} 
        className="flex lg:w-[600px] w-full max-w-2xl items-center bg-surface border border-border rounded-full overflow-hidden focus-within:border-primary transition-colors focus-within:ring-1 focus-within:ring-primary/20"
      >
        <div className="px-4 text-foreground/50">
          <Search className="w-5 h-5" />
        </div>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search..."
          className="flex-1 bg-transparent border-none outline-none py-2 text-foreground placeholder:text-foreground/40"
        />
        <button type="submit" className="px-5 py-2 bg-surface-hover hover:bg-border transition-colors border-l border-border">
          Search
        </button>
      </form>

      <div className="w-10"></div> {/* Placeholder for right side items */}
    </header>
  );
}
