import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import WatchClient from './WatchClient';
import { getSingleParam } from '@/lib/params';
import { checkRateLimit, getClientKey } from '@/lib/rate-limit';
import type { WatchVideoData } from '@/lib/types';
import { isValidYouTubeId } from '@/lib/validation';
import { getVideoDetails } from '@/lib/youtube';

type Props = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

async function checkVideoInfoRateLimit() {
  return checkRateLimit(`video-info:${getClientKey(await headers())}`);
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const searchParams = await props.searchParams;
  const videoId = getSingleParam(searchParams?.v);

  if (!isValidYouTubeId(videoId)) {
    return {
      title: 'Watch',
      description: 'Watch videos on LiteTube.',
      alternates: {
        canonical: '/watch',
      },
    };
  }

  const rateLimit = await checkVideoInfoRateLimit();

  if (!rateLimit.allowed) {
    return {
      title: 'Watch',
      description: 'Watch videos on LiteTube.',
      alternates: {
        canonical: `/watch?v=${encodeURIComponent(videoId)}`,
      },
    };
  }

  try {
    const response = await getVideoDetails(videoId);
    const video = response.data.items?.[0];

    if (!video) {
      throw new Error('Video not found');
    }

    const title = video.snippet.title;
    const description = video.snippet.description || `Watch ${title} on LiteTube.`;
    const image =
      video.snippet.thumbnails.maxres?.url ||
      video.snippet.thumbnails.standard?.url ||
      video.snippet.thumbnails.high?.url;
    const canonical = `/watch?v=${encodeURIComponent(videoId)}`;

    return {
      title,
      description,
      alternates: {
        canonical,
      },
      openGraph: {
        type: 'video.other',
        title,
        description,
        url: canonical,
        images: image ? [{ url: image, alt: title }] : undefined,
      },
      twitter: {
        card: image ? 'summary_large_image' : 'summary',
        title,
        description,
        images: image ? [image] : undefined,
      },
    };
  } catch {
    return {
      title: 'Watch',
      description: 'Watch videos on LiteTube.',
      alternates: {
        canonical: `/watch?v=${encodeURIComponent(videoId)}`,
      },
    };
  }
}

export default async function WatchPage(props: Props) {
  const searchParams = await props.searchParams;
  const videoId = getSingleParam(searchParams?.v);
  const q = getSingleParam(searchParams?.q);
  const list =
    getSingleParam(searchParams?.list) === 'favorites' ? 'favorites' : undefined;

  if (!isValidYouTubeId(videoId)) {
    return (
      <div className="p-10 text-center">
        <h1 className="text-xl font-semibold text-foreground/70">No video specified.</h1>
      </div>
    );
  }

  let initialVideo: WatchVideoData | null = null;

  const rateLimit = await checkVideoInfoRateLimit();

  if (!rateLimit.allowed) {
    return (
      <div className="p-10 text-center">
        <h1 className="text-xl font-semibold text-foreground/70">
          Too many requests. Please try again later.
        </h1>
      </div>
    );
  }

  try {
    const response = await getVideoDetails(videoId);
    const item = response.data.items?.[0];

    if (item) {
      initialVideo = {
        snippet: item.snippet,
        statistics: item.statistics,
      };
    }
  } catch {
    initialVideo = null;
  }

  if (!initialVideo) {
    notFound();
  }

  return (
    <WatchClient
      key={videoId}
      videoId={videoId}
      initialVideo={initialVideo}
      query={q}
      playlist={list}
    />
  );
}
