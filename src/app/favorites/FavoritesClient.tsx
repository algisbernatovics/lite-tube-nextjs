"use client";

import { useFavorites } from '@/lib/useFavorites';
import Link from 'next/link';
import { HeartCrack } from 'lucide-react';
import VideoCard from '@/components/VideoCard';

export default function FavoritesClient() {
  const { favorites } = useFavorites();

  if (favorites.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-center gap-4">
        <div className="rounded-full border border-border-soft bg-surface-elevated p-5 shadow-panel">
          <HeartCrack className="w-12 h-12 text-muted" />
        </div>
        <h2 className="text-xl font-bold">No favorites yet</h2>
        <p className="text-muted max-w-sm">
          Save some videos to your local favorites list and they&apos;ll appear right here.
        </p>
        <Link href="/" className="mt-4 rounded-full bg-primary px-6 py-2 font-semibold text-primary-foreground shadow-brand transition-transform hover:scale-[1.02] active:scale-[0.98] motion-reduce:transform-none">
          Discover Videos
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <div className="rounded-panel border border-border-soft bg-surface/65 p-5 shadow-panel md:p-6">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Saved queue</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight md:text-3xl">Your Local Favorites</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          Your favorites stay in this browser and play through automatically when you start the queue.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {favorites.map(video => (
          <VideoCard
            key={video.id}
            href={`/watch?v=${encodeURIComponent(video.id)}&list=favorites&autoplay=1`}
            title={video.title}
            channelTitle={video.channelTitle}
            thumbnail={video.thumbnail}
          />
        ))}
      </div>
    </div>
  );
}
