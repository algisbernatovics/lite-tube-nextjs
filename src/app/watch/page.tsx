import type { Metadata } from 'next';
import WatchClient from './WatchClient';
import { getVideoDetails } from '@/lib/youtube';
import { getSingleParam, isYouTubeVideoId, normalizeSearchQuery } from '@/lib/youtube-input';

type Props = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const searchParams = await props.searchParams;
  const videoId = getSingleParam(searchParams?.v);

  if (!isYouTubeVideoId(videoId)) {
    return {
      title: 'Watch',
      description: 'Watch videos on LiteTube.',
      alternates: {
        canonical: '/watch',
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
  const v = getSingleParam(searchParams?.v);
  const q = normalizeSearchQuery(getSingleParam(searchParams?.q)) ?? undefined;
  const list = getSingleParam(searchParams?.list) === 'favorites' ? 'favorites' : undefined;
  const autoPlay = getSingleParam(searchParams?.autoplay) !== '0';

  if (!isYouTubeVideoId(v)) {
    return <div className="rounded-panel border border-border-soft bg-surface/70 p-10 text-center text-muted shadow-panel">Invalid or missing video ID.</div>;
  }

  try {
    const response = await getVideoDetails(v);
    const video = response.data.items?.[0];

    if (!video) {
      return <div className="rounded-panel border border-border-soft bg-surface/70 p-10 text-center text-muted shadow-panel">Video not found.</div>;
    }

    return (
      <WatchClient
        key={v}
        videoId={v}
        query={q}
        playlist={list}
        initialVideo={video}
        autoPlay={autoPlay}
      />
    );
  } catch (error) {
    console.error('Unable to load video details:', error);

    return (
      <div className="rounded-panel border border-border-soft bg-surface/70 p-10 text-center text-muted shadow-panel">
        Video details are temporarily unavailable.
      </div>
    );
  }
}
