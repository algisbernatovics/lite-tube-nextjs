import { VideoOff } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { cache } from 'react';
import { JsonLd } from '@/components/seo/JsonLd';
import { EmptyState } from '@/components/ui/EmptyState';
import { buttonStyles } from '@/components/ui/button';
import { WatchClient, type WatchPlaylistContext } from '@/features/watch/WatchClient';
import {
  createMetadata,
  videoDescription,
  videoJsonLd,
} from '@/lib/seo';
import { parsePlaybackMode } from '@/lib/watch-url';
import { getPlaylist, getVideo, searchVideos, YouTubeError } from '@/lib/youtube';
import {
  isYouTubePlaylistId,
  isYouTubeVideoId,
  normalizeSearchQuery,
} from '@/lib/youtube/input';

const getVideoCached = cache(getVideo);
const getPlaylistCached = cache(getPlaylist);

type Props = {
  searchParams: Promise<{
    v?: string | string[];
    q?: string | string[];
    list?: string | string[];
    mode?: string | string[];
  }>;
};

interface QueueResult {
  ids: string[];
  playlistTitle?: string;
}

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

async function loadQueueIds(query: string): Promise<QueueResult> {
  try {
    const results = await searchVideos(query);
    return { ids: results.map((video) => video.id) };
  } catch {
    return { ids: [] };
  }
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const params = await searchParams;
  const videoId = firstParam(params.v);

  if (!isYouTubeVideoId(videoId)) {
    return createMetadata({
      title: 'Watch',
      description: 'Watch videos on LiteTube.',
      path: '/watch',
      index: false,
    });
  }

  const canonicalPath = `/watch?v=${videoId}`;

  try {
    const video = await getVideoCached(videoId);

    return createMetadata({
      title: video.title,
      description: videoDescription(video),
      path: canonicalPath,
      type: 'video.other',
      images: [{ url: video.thumbnailUrl, alt: video.title }],
    });
  } catch {
    return createMetadata({
      title: 'Watch',
      description: 'Watch videos on LiteTube.',
      path: canonicalPath,
      index: false,
    });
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
  const playlistParam = firstParam(params.list);
  const favoritePlaylist = playlistParam === 'favorites';
  const youtubePlaylistId =
    !favoritePlaylist && isYouTubePlaylistId(playlistParam) ? playlistParam : undefined;
  const mode = parsePlaybackMode(firstParam(params.mode));

  if (!isYouTubeVideoId(videoId)) {
    return (
      <WatchError
        title="Invalid video"
        description="This watch link does not contain a valid YouTube video ID."
      />
    );
  }

  let queuePromise: Promise<QueueResult>;

  if (favoritePlaylist) {
    queuePromise = Promise.resolve({ ids: [] });
  } else if (youtubePlaylistId) {
    queuePromise = getPlaylistCached(youtubePlaylistId)
      .then((playlist) => ({
        ids: playlist.items.map((item) => item.videoId),
        playlistTitle: playlist.title,
      }))
      .catch(() => ({ ids: [] }));
  } else if (query) {
    queuePromise = loadQueueIds(query);
  } else {
    queuePromise = Promise.resolve({ ids: [] });
  }

  let video;
  let queue: QueueResult;

  try {
    [video, queue] = await Promise.all([getVideoCached(videoId), queuePromise]);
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

  let playlist: WatchPlaylistContext | undefined;

  if (favoritePlaylist) {
    playlist = { kind: 'favorites' };
  } else if (youtubePlaylistId && queue.playlistTitle) {
    playlist = { kind: 'youtube', id: youtubePlaylistId, title: queue.playlistTitle };
  }

  const structuredData = videoJsonLd(video);

  return (
    <>
      {structuredData ? <JsonLd data={structuredData} /> : null}
      <WatchClient
        initialVideo={video}
        query={playlist ? undefined : query}
        playlist={playlist}
        queueIds={queue.ids}
        initialMode={mode}
      />
    </>
  );
}
