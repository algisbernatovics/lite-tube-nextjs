"use client";

import { useFavorites } from '@/lib/favorites-context';
import Link from 'next/link';
import Image from 'next/image';
import { HeartCrack } from 'lucide-react';

export default function FavoritesContent() {
  const { favorites } = useFavorites();

  if (favorites.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-center gap-4">
        <HeartCrack className="w-16 h-16 text-foreground/20" aria-hidden />
        <h1 className="text-xl font-bold">No favorites yet</h1>
        <p className="text-foreground/60 max-w-sm">
          Save some videos to your local favorites list and they&apos;ll appear right here.
        </p>
        <Link
          href="/"
          className="px-6 py-2 mt-4 bg-primary text-white rounded-full font-medium hover:bg-primary/90 transition-colors"
        >
          Discover Videos
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Your Local Favorites</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {favorites.map((video) => (
          <Link
            href={`/watch?v=${encodeURIComponent(video.id)}&list=favorites`}
            key={video.id}
            className="group flex flex-col gap-3 cursor-pointer"
          >
            <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-surface">
              <Image
                src={video.thumbnail}
                alt={video.title}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 25vw"
                className="object-cover group-hover:scale-105 transition-transform duration-300"
              />
            </div>
            <div className="flex flex-col">
              <h2 className="font-medium text-foreground line-clamp-2 leading-snug group-hover:text-primary transition-colors">
                {video.title}
              </h2>
              <span className="text-sm text-foreground/60 mt-1">
                {video.channelTitle}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
