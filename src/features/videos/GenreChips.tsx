import Link from 'next/link';
import { cn } from '@/lib/utils';

export const CURATED_GENRES = [
  { label: 'Pop', query: 'pop hits mix' },
  { label: 'Lo-Fi', query: 'lofi mix' },
  { label: 'Acoustic', query: 'acoustic session' },
  { label: 'Electronic', query: 'electronic mix' },
] as const;

function chipClassName(active: boolean) {
  return cn(
    'rounded-full px-3.5 py-1.5 font-label text-label-md transition-colors duration-[120ms] ease-out',
    active
      ? 'bg-primary text-on-primary'
      : 'border border-outline-variant bg-surface-container text-on-surface-variant hover:bg-surface-high hover:text-on-surface'
  );
}

export function GenreChips({
  basePath,
  activeQuery,
}: {
  basePath: string;
  activeQuery: string | null;
}) {
  const normalizedActive = activeQuery?.toLowerCase() ?? '';
  const allActive = !CURATED_GENRES.some((genre) => genre.query === normalizedActive);

  return (
    <div role="group" aria-label="Browse by genre" className="flex flex-wrap items-center gap-1">
      <Link
        href={basePath}
        aria-current={allActive ? 'true' : undefined}
        className={chipClassName(allActive)}
      >
        All
      </Link>
      {CURATED_GENRES.map((genre) => {
        const active = normalizedActive === genre.query;

        return (
          <Link
            key={genre.query}
            href={`${basePath}?q=${encodeURIComponent(genre.query)}`}
            aria-current={active ? 'true' : undefined}
            className={chipClassName(active)}
          >
            {genre.label}
          </Link>
        );
      })}
    </div>
  );
}
