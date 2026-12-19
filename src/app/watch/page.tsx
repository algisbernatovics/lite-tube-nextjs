import { VideoOff } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { cache } from 'react';
import { EmptyState } from '@/components/ui/EmptyState';
import { buttonStyles } from '@/components/ui/button';
import { WatchClient } from '@/features/watch/WatchClient';
import { getVideo, YouTubeError } from '@/lib/youtube';
import { isYouTubeVideoId } from '@/lib/youtube/input';

const getVideoCached = cache(getVideo);

type Props = {
  searchParams: Promise<{ v?: string | string[] }>;
};

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const videoId = firstParam((await searchParams).v);

  if (!isYouTubeVideoId(videoId)) {
    return {
      title: 'Watch',
      description: 'Watch videos on LiteTube.',
      alternates: { canonical: '/watch' },
    };
  }

  try {
    const video = await getVideoCached(videoId);
    const canonical = `/watch?v=${videoId}`;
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
      alternates: { canonical: `/watch?v=${videoId}` },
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
  const videoId = firstParam((await searchParams).v);

  if (!isYouTubeVideoId(videoId)) {
    return (
      <WatchError
        title="Invalid video"
        description="This watch link does not contain a valid YouTube video ID."
      />
    );
  }

  let video;

  try {
    video = await getVideoCached(videoId);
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

  return <WatchClient video={video} />;
}
