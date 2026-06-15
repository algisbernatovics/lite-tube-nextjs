import type { Metadata } from 'next';
import { Suspense } from 'react';
import WatchClient from './WatchClient';
import { getVideoDetails } from '@/lib/youtube';

type Props = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

function getSingleParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const searchParams = await props.searchParams;
  const videoId = searchParams?.v as string | undefined;

  if (!videoId) {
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
  const q = getSingleParam(searchParams?.q);
  const list = getSingleParam(searchParams?.list) === 'favorites' ? 'favorites' : undefined;

  if (!v) {
    return <div className="p-10 text-center text-foreground/50">No video specified.</div>;
  }

  return (
    <Suspense fallback={
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="animate-pulse w-full aspect-video bg-surface rounded-2xl"></div>
        <div className="animate-pulse h-8 bg-surface rounded w-3/4"></div>
      </div>
    }>
      <WatchClient key={v} videoId={v} query={q} playlist={list} />
    </Suspense>
  );
}
