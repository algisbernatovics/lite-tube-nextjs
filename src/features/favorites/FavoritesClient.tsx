'use client';

import { HeartCrack, Play, X } from 'lucide-react';
import Link from 'next/link';
import { EmptyState } from '@/components/ui/EmptyState';
import { buttonStyles } from '@/components/ui/button';
import { VideoCard } from '@/features/videos/VideoCard';
import { buildWatchHref } from '@/lib/watch-url';
import { useFavorites } from './store';

export function FavoritesClient() {
  const { favorites, removeFavorite, clearFavorites } = useFavorites();

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-baseline gap-2">
          <h1 className="font-headline text-headline-lg text-on-surface">Favorites</h1>
          <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
            {favorites.length} saved
          </span>
        </div>

        {favorites.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={buildWatchHref({ videoId: favorites[0].id, playlist: 'favorites' })}
              className={buttonStyles({ variant: 'primary' })}
            >
              <Play aria-hidden="true" className="size-[18px] fill-current" />
              Play all
            </Link>
            <button
              type="button"
              onClick={clearFavorites}
              className={buttonStyles({ variant: 'secondary', size: 'sm' })}
            >
              Clear all
            </button>
          </div>
        ) : null}
      </div>

      {favorites.length === 0 ? (
        <EmptyState
          icon={<HeartCrack aria-hidden="true" className="size-7" />}
          title="No favorites yet"
          description="Save videos to see them here."
          action={
            <Link href="/" className={buttonStyles({ variant: 'primary' })}>
              Discover videos
            </Link>
          }
        />
      ) : (
        <section
          aria-label="Saved videos"
          className="grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        >
          {favorites.map((video, index) => (
            <div key={video.id} className="relative flex flex-col">
              <VideoCard
                video={video}
                href={buildWatchHref({ videoId: video.id, playlist: 'favorites' })}
                reserveActionSpace
                priority={index < 4}
              />
              <button
                type="button"
                aria-label={`Remove ${video.title} from favorites`}
                onClick={() => removeFavorite(video.id)}
                className="absolute bottom-1 right-0 inline-flex size-8 items-center justify-center rounded-full border border-outline-variant bg-surface-container text-on-surface-variant transition-colors duration-[120ms] ease-out hover:bg-surface-high hover:text-on-surface"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
