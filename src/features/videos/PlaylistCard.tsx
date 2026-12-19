import { ListVideo } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import type { PlaylistSummary } from '@/lib/youtube/types';

export function PlaylistCard({
  playlist,
  priority = false,
}: {
  playlist: PlaylistSummary;
  priority?: boolean;
}) {
  const countLabel =
    playlist.videoCount == null
      ? 'Playlist'
      : `${playlist.videoCount} ${playlist.videoCount === 1 ? 'video' : 'videos'}`;

  return (
    <Link
      href={`/playlist?list=${encodeURIComponent(playlist.id)}`}
      className="group -m-2 flex h-full flex-col gap-2 rounded-md p-2 transition-colors duration-[120ms] ease-out hover:bg-surface-low"
    >
      <div className="relative aspect-video w-full overflow-hidden rounded-md border border-outline-variant bg-surface-container">
        {playlist.thumbnailUrl ? (
          <Image
            src={playlist.thumbnailUrl}
            alt=""
            fill
            unoptimized
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : 'auto'}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw"
            className="object-cover transition-transform duration-200 ease-[cubic-bezier(0.2,0,0,1)] group-hover:scale-105 motion-reduce:transform-none"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-on-surface-variant">
            <ListVideo aria-hidden="true" className="size-10" />
          </div>
        )}
        <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-sm bg-[#0E1015]/90 px-1.5 py-0.5 font-mono text-mono-sm text-[#F3F4F6] tabular-nums">
          <ListVideo aria-hidden="true" className="size-3.5" />
          {countLabel}
        </span>
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        <h2 className="line-clamp-2 font-title text-title-md text-on-surface text-balance transition-colors duration-[120ms] ease-out group-hover:text-primary">
          {playlist.title}
        </h2>
        <p className="truncate font-body text-body-sm text-on-surface-variant">
          {playlist.channelTitle}
        </p>
      </div>
    </Link>
  );
}
