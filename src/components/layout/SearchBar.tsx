'use client';

import { Search } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

function SearchForm({ query = '' }: { query?: string }) {
  return (
    <form
      role="search"
      action="/"
      method="get"
      className="flex w-full max-w-lg items-center overflow-hidden rounded-full border border-outline-variant bg-surface-container transition-colors duration-[120ms] ease-out focus-within:border-primary"
    >
      <Search
        aria-hidden="true"
        className="ml-4 mr-2 size-5 shrink-0 text-on-surface-variant"
      />
      <input
        key={query}
        type="search"
        name="q"
        defaultValue={query}
        aria-label="Search videos"
        placeholder="Search videos..."
        maxLength={100}
        className="min-w-0 flex-1 border-none bg-transparent py-2 pr-3 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none"
      />
      <button
        type="submit"
        aria-label="Submit search"
        className="border-l border-outline-variant bg-surface-high px-3 py-2 font-label text-label-lg text-on-surface transition-colors duration-[120ms] ease-out hover:bg-primary hover:text-on-primary sm:px-5"
      >
        <span className="hidden sm:inline">Search</span>
        <Search aria-hidden="true" className="size-5 sm:hidden" />
      </button>
    </form>
  );
}

function SearchBarWithParams() {
  const searchParams = useSearchParams();
  const query = searchParams.get('q')?.trim() ?? '';

  return <SearchForm query={query} />;
}

export function SearchBar() {
  return (
    <Suspense fallback={<SearchForm />}>
      <SearchBarWithParams />
    </Suspense>
  );
}
