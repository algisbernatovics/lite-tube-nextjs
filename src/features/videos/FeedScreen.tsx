import { SearchX, WifiOff } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { EmptyState } from '@/components/ui/EmptyState';
import { buttonStyles } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { buildWatchHref } from '@/lib/watch-url';
import { searchCatalog, YouTubeError } from '@/lib/youtube';
import { normalizeSearchQuery, parseYouTubeInput } from '@/lib/youtube/input';
import type { SearchCatalog } from '@/lib/youtube/types';
import { GenreChips } from './GenreChips';
import { PlaylistCard } from './PlaylistCard';
import { VideoCard } from './VideoCard';

function countLabel(videos: number, playlists: number) {
  const parts: string[] = [];

  if (playlists > 0) {
    parts.push(`${playlists} ${playlists === 1 ? 'playlist' : 'playlists'}`);
  }

  if (videos > 0 || playlists === 0) {
    parts.push(`${videos} ${videos === 1 ? 'video' : 'videos'}`);
  }

  return parts.join(' · ');
}

function FeedHeader({
  heading,
  count,
  basePath,
  activeQuery,
}: {
  heading: string;
  count: string | null;
  basePath: string;
  activeQuery: string | null;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-wrap items-baseline gap-2">
        <h1 className="font-headline text-headline-lg text-on-surface text-balance">{heading}</h1>
        {count != null ? (
          <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
            {count}
          </span>
        ) : null}
      </div>
      <GenreChips basePath={basePath} activeQuery={activeQuery} />
    </div>
  );
}

export async function FeedScreen({
  rawQuery,
  basePath,
  baseQuery,
  baseHeading,
}: {
  rawQuery: string | undefined;
  basePath: string;
  baseQuery: string;
  baseHeading: string;
}) {
  const parsedInput = parseYouTubeInput(rawQuery);

  if (parsedInput) {
    redirect(
      parsedInput.kind === 'playlist'
        ? `/playlist?list=${encodeURIComponent(parsedInput.playlistId)}`
        : buildWatchHref({
            videoId: parsedInput.videoId,
            playlist: parsedInput.playlistId,
          })
    );
  }

  const normalized = normalizeSearchQuery(rawQuery);
  const hasInvalidQuery =
    typeof rawQuery === 'string' && rawQuery.trim().length > 0 && normalized === null;
  const activeQuery = normalized ?? baseQuery;
  const heading = normalized ? `Results for "${normalized}"` : baseHeading;

  if (hasInvalidQuery) {
    return (
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <FeedHeader heading="Search error" count={null} basePath={basePath} activeQuery={null} />
        <EmptyState
          icon={<SearchX aria-hidden="true" className="size-7" />}
          title="Invalid search query"
          description="Search queries must be between 1 and 100 characters, or a YouTube video or playlist link."
          action={
            <Link href={basePath} className={buttonStyles({ variant: 'primary' })}>
              Back to trending
            </Link>
          }
        />
      </div>
    );
  }

  let catalog: SearchCatalog;

  try {
    catalog = await searchCatalog(activeQuery);
  } catch (error) {
    if (!(error instanceof YouTubeError)) {
      console.error('Unexpected feed error:', error);
    }

    return (
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <FeedHeader heading={heading} count={null} basePath={basePath} activeQuery={normalized} />
        <EmptyState
          icon={<WifiOff aria-hidden="true" className="size-7" />}
          title="Videos are temporarily unavailable"
          description="YouTube did not return results for this feed. Try again in a moment."
          action={
            <Link href={basePath} className={buttonStyles({ variant: 'primary' })}>
              Back to trending
            </Link>
          }
        />
      </div>
    );
  }

  const { videos, playlists } = catalog;
  const isEmpty = videos.length === 0 && playlists.length === 0;

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <FeedHeader
        heading={heading}
        count={countLabel(videos.length, playlists.length)}
        basePath={basePath}
        activeQuery={normalized}
      />

      {!normalized ? (
        <p className="max-w-2xl font-body text-body-md text-on-surface-variant text-pretty">
          Search YouTube videos and playlists, save favorites in your browser, and play mixes
          with None, Repeat, or Shuffle.
        </p>
      ) : null}

      {isEmpty ? (
        <EmptyState
          icon={<SearchX aria-hidden="true" className="size-7" />}
          title="No matching videos or playlists"
          description="Try another keyword, paste a YouTube link, or browse the trending feed."
          action={
            <Link href={basePath} className={buttonStyles({ variant: 'primary' })}>
              Reset search
            </Link>
          }
        />
      ) : null}

      {playlists.length > 0 ? (
        <section aria-label="Playlists" className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-headline text-headline-md text-on-surface">Playlists</h2>
            <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
              {playlists.length} {playlists.length === 1 ? 'playlist' : 'playlists'}
            </span>
          </div>
          <div className="grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {playlists.map((playlist, index) => (
              <PlaylistCard key={playlist.id} playlist={playlist} priority={index < 4} />
            ))}
          </div>
        </section>
      ) : null}

      {videos.length > 0 ? (
        <section
          aria-label="Videos"
          className={cn('flex flex-col gap-3', playlists.length > 0 && 'border-t border-outline-variant pt-6')}
        >
          {playlists.length > 0 ? (
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-headline text-headline-md text-on-surface">Videos</h2>
              <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                {videos.length} {videos.length === 1 ? 'video' : 'videos'}
              </span>
            </div>
          ) : null}
          <div className="grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {videos.map((video, index) => (
              <VideoCard
                key={video.id}
                video={video}
                href={buildWatchHref({ videoId: video.id, query: activeQuery })}
                priority={index < 4}
              />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
