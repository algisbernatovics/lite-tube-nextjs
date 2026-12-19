import { ThemeToggle } from '@/features/theme/ThemeToggle';
import { Brand } from './Brand';
import { SearchBar } from './SearchBar';

export function Header() {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-outline-variant bg-surface-low/95 px-4 backdrop-blur lg:px-6">
      <div className="flex items-center md:hidden">
        <Brand />
      </div>

      <div className="flex min-w-0 flex-1 items-center justify-center">
        <SearchBar />
      </div>

      <ThemeToggle />
    </header>
  );
}
