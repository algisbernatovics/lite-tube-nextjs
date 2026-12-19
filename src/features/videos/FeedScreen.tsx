import { SearchX, WifiOff } from 'lucide-react';
import Link from 'next/link';
import { EmptyState } from '@/components/ui/EmptyState';
import { buttonStyles } from '@/components/ui/button';
import { buildWatchHref } from '@/lib/watch-url';
import { searchVideos, YouTubeError } from '@/lib/youtube';
import { normalizeSearchQuery } from '@/lib/youtube/input';
import { GenreChips } from './GenreChips';
import { VideoCard } from './VideoCard';

function FeedHeader({
  heading,
  count,
  basePath,
  activeQuery,
}: {
  heading: string;
  count: number | null;
  basePath: string;
  activeQuery: string | null;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-wrap items-baseline gap-2">
        <h1 className="font-headline text-headline-lg text-on-surface text-balance">{heading}</h1>
        {count != null ? (
          <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
            {count} {count === 1 ? 'video' : 'videos'}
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
          description="Search queries must be between 1 and 100 characters."
          action={
            <Link href={basePath} className={buttonStyles({ variant: 'primary' })}>
              Back to trending
            </Link>
          }
        />
      </div>
    );
  }

  let videos;

  try {
    videos = await searchVideos(activeQuery);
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

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <FeedHeader
        heading={heading}
        count={videos.length}
        basePath={basePath}
        activeQuery={normalized}
      />

      {videos.length === 0 ? (
        <EmptyState
          icon={<SearchX aria-hidden="true" className="size-7" />}
          title="No matching videos"
          description="Try another keyword or browse the trending feed."
          action={
            <Link href={basePath} className={buttonStyles({ variant: 'primary' })}>
              Reset search
            </Link>
          }
        />
      ) : (
        <section
          aria-label="Videos"
          className="grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        >
          {videos.map((video, index) => (
            <VideoCard
              key={video.id}
              video={video}
              href={buildWatchHref({ videoId: video.id, query: activeQuery })}
              priority={index < 4}
            />
          ))}
        </section>
      )}
    </div>
  );
}
