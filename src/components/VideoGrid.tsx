"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';

interface SearchApiItem {
  id?: { videoId?: string };
  snippet: {
    title: string;
    channelTitle: string;
    thumbnails: {
      high?: { url: string };
      medium?: { url: string };
    };
  };
}

interface VideoSnippet {
  id: { videoId: string };
  snippet: {
    title: string;
    channelTitle: string;
    thumbnails: {
      high: { url: string };
      medium: { url: string };
    };
  };
}

interface SearchResponse {
  items?: SearchApiItem[];
  error?: string;
  debug?: {
    message?: string;
    upstreamStatus?: number | null;
    rawResponse?: string;
  };
}

export default function VideoGrid({ query }: { query: string }) {
  const [videos, setVideos] = useState<VideoSnippet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<SearchResponse['debug'] | null>(null);

  useEffect(() => {
    fetch(`/api/search?q=${encodeURIComponent(query)}`)
      .then(res => res.json())
      .then((data: SearchResponse) => {
        if (data.error) {
          setVideos([]);
          setError(data.debug ?? { message: data.error });
          return;
        }

        if (data.items) {
          setError(null);
          setVideos(
            data.items.filter((item): item is VideoSnippet => typeof item.id?.videoId === 'string')
          );
        }
      })
      .finally(() => setLoading(false));
  }, [query]);

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {[...Array(12)].map((_, i) => (
          <div key={i} className="animate-pulse flex flex-col gap-3">
            <div className="bg-surface w-full aspect-video rounded-xl"></div>
            <div className="h-4 bg-surface rounded w-3/4"></div>
            <div className="h-4 bg-surface rounded w-1/2"></div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-primary/30 bg-surface p-5 text-left">
        <p className="text-sm font-semibold text-primary">Search failed</p>
        {error.message ? (
          <p className="mt-2 text-sm text-foreground/70">{error.message}</p>
        ) : null}
        {typeof error.upstreamStatus === 'number' ? (
          <p className="mt-1 text-sm text-foreground/60">Upstream status: {error.upstreamStatus}</p>
        ) : null}
        {error.rawResponse ? (
          <pre className="mt-4 max-h-96 overflow-auto rounded-xl bg-background p-4 text-xs text-foreground/75 whitespace-pre-wrap break-words">
            {error.rawResponse}
          </pre>
        ) : null}
      </div>
    );
  }

  if (videos.length === 0) {
    return <div className="text-foreground/50 py-10 text-center">No results found for &quot;{query}&quot;.</div>;
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {videos.map(video => (
        <Link href={`/watch?v=${video.id.videoId}&q=${encodeURIComponent(query)}`} key={video.id.videoId} className="group flex flex-col gap-3 cursor-pointer">
          <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-surface">
            <Image
              src={video.snippet.thumbnails.high?.url || video.snippet.thumbnails.medium?.url} 
              alt={video.snippet.title}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 25vw"
              className="object-cover group-hover:scale-105 transition-transform duration-300"
              unoptimized
            />
          </div>
          <div className="flex flex-col">
            <h3 className="font-medium text-foreground line-clamp-2 leading-snug group-hover:text-primary transition-colors">
              {video.snippet.title}
            </h3>
            <span className="text-sm text-foreground/60 mt-1">
              {video.snippet.channelTitle}
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}
