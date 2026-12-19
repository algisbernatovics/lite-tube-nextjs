import Image from 'next/image';
import Link from 'next/link';
import { formatDuration } from '@/lib/youtube/input';
import type { SearchVideo } from '@/lib/youtube/types';
import { cn } from '@/lib/utils';

export function VideoCard({
  video,
  href,
  priority = false,
  reserveActionSpace = false,
}: {
  video: SearchVideo;
  href: string;
  priority?: boolean;
  reserveActionSpace?: boolean;
}) {
  const duration = formatDuration(video.durationSeconds);

  return (
    <Link
      href={href}
      className="group -m-2 flex h-full flex-col gap-2 rounded-md p-2 transition-colors duration-[120ms] ease-out hover:bg-surface-low"
    >
      <div className="relative aspect-video w-full overflow-hidden rounded-md border border-outline-variant bg-surface-container">
        <Image
          src={video.thumbnailUrl}
          alt=""
          fill
          unoptimized
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw"
          className="object-cover transition-transform duration-200 ease-[cubic-bezier(0.2,0,0,1)] group-hover:scale-105 motion-reduce:transform-none"
        />
        {duration ? (
          <span className="absolute bottom-2 right-2 rounded-sm bg-[#0E1015]/90 px-1.5 py-0.5 font-mono text-mono-sm text-[#F3F4F6] tabular-nums">
            {duration}
          </span>
        ) : null}
      </div>
      <div className={cn('flex min-w-0 flex-col gap-1', reserveActionSpace && 'pr-8')}>
        <h2 className="line-clamp-2 font-title text-title-md text-on-surface text-balance transition-colors duration-[120ms] ease-out group-hover:text-primary">
          {video.title}
        </h2>
        <p className="truncate font-body text-body-sm text-on-surface-variant">
          {video.channelTitle}
        </p>
      </div>
    </Link>
  );
}
