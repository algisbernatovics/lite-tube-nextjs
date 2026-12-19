import { VideoOff } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { cache } from 'react';
import { EmptyState } from '@/components/ui/EmptyState';
import { buttonStyles } from '@/components/ui/button';
import { WatchClient } from '@/features/watch/WatchClient';
import type { WatchPlaylist } from '@/lib/watch-url';
import { getVideo, searchVideos, YouTubeError } from '@/lib/youtube';
import { isYouTubeVideoId, normalizeSearchQuery } from '@/lib/youtube/input';

const getVideoCached = cache(getVideo);

type Props = {
  searchParams: Promise<{
    v?: string | string[];
    q?: string | string[];
    list?: string | string[];
  }>;
};

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

async function loadQueueIds(query: string) {
  try {
    const results = await searchVideos(query);
    return results.map((video) => video.id);
  } catch {
    return [];
  }
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const params = await searchParams;
  const videoId = firstParam(params.v);
  const query = normalizeSearchQuery(firstParam(params.q)) ?? undefined;
  const playlist = firstParam(params.list) === 'favorites' ? 'favorites' : undefined;

  if (!isYouTubeVideoId(videoId)) {
    return {
      title: 'Watch',
      description: 'Watch videos on LiteTube.',
      alternates: { canonical: '/watch' },
    };
  }

  const watchParams = new URLSearchParams({ v: videoId });

  if (playlist) {
    watchParams.set('list', playlist);
  } else if (query) {
    watchParams.set('q', query);
  }

  const canonical = `/watch?${watchParams.toString()}`;

  try {
    const video = await getVideoCached(videoId);
    const description = video.description.slice(0, 160) || `Watch ${video.title} on LiteTube.`;

    return {
      title: video.title,
      description,
      alternates: { canonical },
      openGraph: {
        type: 'video.other',
        title: video.title,
        description,
        url: canonical,
        images: [{ url: video.thumbnailUrl, alt: video.title }],
      },
      twitter: {
        card: 'summary_large_image',
        title: video.title,
        description,
        images: [video.thumbnailUrl],
      },
    };
  } catch {
    return {
      title: 'Watch',
      description: 'Watch videos on LiteTube.',
      alternates: { canonical },
    };
  }
}

function WatchError({ title, description }: { title: string; description: string }) {
  return (
    <EmptyState
      icon={<VideoOff aria-hidden="true" className="size-7" />}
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

export default async function WatchPage({ searchParams }: Props) {
  const params = await searchParams;
  const videoId = firstParam(params.v);
  const query = normalizeSearchQuery(firstParam(params.q)) ?? undefined;
  const playlist: WatchPlaylist | undefined =
    firstParam(params.list) === 'favorites' ? 'favorites' : undefined;

  if (!isYouTubeVideoId(videoId)) {
    return (
      <WatchError
        title="Invalid video"
        description="This watch link does not contain a valid YouTube video ID."
      />
    );
  }

  const queueQuery = playlist ? undefined : query;
  const queuePromise = queueQuery ? loadQueueIds(queueQuery) : Promise.resolve([]);
  let video;
  let queueIds: string[];

  try {
    [video, queueIds] = await Promise.all([getVideoCached(videoId), queuePromise]);
  } catch (error) {
    if (error instanceof YouTubeError && error.code === 'not_found') {
      return (
        <WatchError
          title="Video not found"
          description="This video may be private, removed, or unavailable in your region."
        />
      );
    }

    if (!(error instanceof YouTubeError)) {
      console.error('Unexpected watch error:', error);
    }

    return (
      <WatchError
        title="Video details are temporarily unavailable"
        description="YouTube did not return details for this video. Try again in a moment."
      />
    );
  }

  return (
    <WatchClient
      initialVideo={video}
      query={query}
      playlist={playlist}
      queueIds={queueIds}
    />
  );
}
