import { ArrowLeft, ListVideo, Play } from 'lucide-react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { cache } from 'react';
import { JsonLd } from '@/components/seo/JsonLd';
import { EmptyState } from '@/components/ui/EmptyState';
import { buttonStyles } from '@/components/ui/button';
import { VideoCard } from '@/features/videos/VideoCard';
import { createMetadata, playlistDescription, playlistJsonLd } from '@/lib/seo';
import { buildWatchHref } from '@/lib/watch-url';
import { getPlaylist, YouTubeError } from '@/lib/youtube';
import { isYouTubePlaylistId } from '@/lib/youtube/input';

const getPlaylistCached = cache(getPlaylist);

type Props = {
  searchParams: Promise<{ list?: string | string[] }>;
};

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const playlistId = firstParam((await searchParams).list);

  if (!isYouTubePlaylistId(playlistId)) {
    return createMetadata({
      title: 'Playlist',
      description: 'Play a YouTube playlist on LiteTube.',
      path: '/playlist',
      index: false,
    });
  }

  const canonicalPath = `/playlist?list=${encodeURIComponent(playlistId)}`;

  try {
    const playlist = await getPlaylistCached(playlistId);

    return createMetadata({
      title: playlist.title,
      description: playlistDescription(playlist),
      path: canonicalPath,
      images: playlist.thumbnailUrl
        ? [{ url: playlist.thumbnailUrl, alt: playlist.title }]
        : undefined,
    });
  } catch {
    return createMetadata({
      title: 'Playlist',
      description: 'Play a YouTube playlist on LiteTube.',
      path: canonicalPath,
      index: false,
    });
  }
}

function PlaylistError({ title, description }: { title: string; description: string }) {
  return (
    <EmptyState
      icon={<ListVideo aria-hidden="true" className="size-7" />}
      title={title}
      description={description}
      action={
        <Link href="/" className={buttonStyles({ variant: 'primary' })}>
          Back to feed
        </Link>
      }
    />
  );
}

export default async function PlaylistPage({ searchParams }: Props) {
  const playlistId = firstParam((await searchParams).list);

  if (!isYouTubePlaylistId(playlistId)) {
    return (
      <PlaylistError
        title="Invalid playlist"
        description="This link does not contain a valid YouTube playlist ID."
      />
    );
  }

  let playlist;

  try {
    playlist = await getPlaylistCached(playlistId);
  } catch (error) {
    if (error instanceof YouTubeError && error.code === 'not_found') {
      return (
        <PlaylistError
          title="Playlist not found"
          description="This playlist may be private, removed, or unavailable in your region."
        />
      );
    }

    if (!(error instanceof YouTubeError)) {
      console.error('Unexpected playlist error:', error);
    }

    return (
      <PlaylistError
        title="Playlist is temporarily unavailable"
        description="YouTube did not return details for this playlist. Try again in a moment."
      />
    );
  }

  const count = playlist.videoCount ?? playlist.items.length;
  const countLabel = `${count} ${count === 1 ? 'video' : 'videos'}`;
  const firstItem = playlist.items[0];

  return (
    <>
      <JsonLd data={playlistJsonLd(playlist)} />
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1 rounded-full py-1 font-label text-label-md text-on-surface-variant transition-colors duration-[120ms] ease-out hover:text-on-surface"
        >
          <ArrowLeft aria-hidden="true" className="size-[18px]" />
          Back to feed
        </Link>
      </div>

      <section
        aria-label="Playlist summary"
        className="flex flex-col gap-6 rounded-lg border border-outline-variant bg-surface-low p-4 md:flex-row md:items-center md:p-6"
      >
        <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-md border border-outline-variant bg-surface-container md:w-64 lg:w-72">
          {playlist.thumbnailUrl ? (
            <Image
              src={playlist.thumbnailUrl}
              alt=""
              fill
              unoptimized
              priority
              sizes="(max-width: 768px) 100vw, 288px"
              className="object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-on-surface-variant">
              <ListVideo aria-hidden="true" className="size-10" />
            </div>
          )}
          <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-sm bg-[#0E1015]/90 px-1.5 py-0.5 font-mono text-mono-sm text-[#F3F4F6] tabular-nums">
            <ListVideo aria-hidden="true" className="size-3.5" />
            {countLabel}
          </span>
        </div>

        <div className="flex min-w-0 flex-col gap-2">
          <h1 className="font-headline text-headline-lg text-on-surface text-balance">
            {playlist.title}
          </h1>
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="font-title text-title-md text-on-surface">
              {playlist.channelTitle}
            </span>
            <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
              {countLabel}
            </span>
          </div>
          {firstItem ? (
            <div className="pt-2">
              <Link
                href={buildWatchHref({ videoId: firstItem.videoId, playlist: playlist.id })}
                className={buttonStyles({ variant: 'primary' })}
              >
                <Play aria-hidden="true" className="size-[18px] fill-current" />
                Play all
              </Link>
            </div>
          ) : null}
        </div>
      </section>

      {playlist.items.length > 0 ? (
        <section
          aria-label="Playlist videos"
          className="grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        >
          {playlist.items.map((item, index) => (
            <VideoCard
              key={item.videoId}
              video={{
                id: item.videoId,
                title: item.title,
                channelTitle: item.channelTitle,
                thumbnailUrl: item.thumbnailUrl,
                durationSeconds: item.durationSeconds,
              }}
              href={buildWatchHref({ videoId: item.videoId, playlist: playlist.id })}
              priority={index < 4}
            />
          ))}
        </section>
      ) : (
        <EmptyState
          icon={<ListVideo aria-hidden="true" className="size-7" />}
          title="This playlist is empty"
          description="There are no playable videos in this playlist right now."
          action={
            <Link href="/" className={buttonStyles({ variant: 'primary' })}>
              Back to feed
            </Link>
          }
        />
      )}
      </div>
    </>
  );
}
