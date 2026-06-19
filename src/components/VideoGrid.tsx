"use client";

import Link from 'next/link';
import Image from 'next/image';
import type { SearchGridItem } from '@/lib/types';

export default function VideoGrid({
  query,
  initialVideos,
  initialError = null,
}: {
  query: string;
  initialVideos: SearchGridItem[];
  initialError?: string | null;
}) {
  if (initialError) {
    return (
      <div className="rounded-2xl border border-primary/30 bg-surface p-5 text-left">
        <p className="text-sm font-semibold text-primary">Search failed</p>
        <p className="mt-2 text-sm text-foreground/70">{initialError}</p>
      </div>
    );
  }

  if (initialVideos.length === 0) {
    return (
      <div className="text-foreground/50 py-10 text-center">
        No results found for &quot;{query}&quot;.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {initialVideos.map((video) => (
        <Link
          href={`/watch?v=${video.id.videoId}&q=${encodeURIComponent(query)}`}
          key={video.id.videoId}
          className="group flex flex-col gap-3 cursor-pointer"
        >
          <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-surface">
            <Image
              src={
                video.snippet.thumbnails.high?.url ||
                video.snippet.thumbnails.medium?.url ||
                `https://i.ytimg.com/vi/${video.id.videoId}/hqdefault.jpg`
              }
              alt={video.snippet.title}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 25vw"
              className="object-cover group-hover:scale-105 transition-transform duration-300"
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
