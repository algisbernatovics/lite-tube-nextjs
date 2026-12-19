'use client';

import { ArrowLeft, Share2 } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { buttonStyles } from '@/components/ui/button';
import type { VideoDetails } from '@/lib/youtube/types';
import { formatViewCount } from '@/lib/youtube/input';
import { shareOrCopy } from './share';
import { YouTubePlayerView } from './YouTubePlayer';

type ShareStatus = 'idle' | 'copied' | 'shared' | 'failed';

export function WatchClient({ video }: { video: VideoDetails }) {
  const [shareStatus, setShareStatus] = useState<ShareStatus>('idle');
  const resetTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimer.current != null) {
        window.clearTimeout(resetTimer.current);
      }
    };
  }, []);

  const views = formatViewCount(video.viewCount);

  async function handleShare() {
    if (resetTimer.current != null) {
      window.clearTimeout(resetTimer.current);
    }

    try {
      const outcome = await shareOrCopy({
        url: window.location.href,
        title: video.title,
        text: `Watch ${video.title} from ${video.channelTitle}`,
      });

      if (outcome === 'cancelled') {
        return;
      }

      setShareStatus(outcome);
    } catch {
      setShareStatus('failed');
    }

    resetTimer.current = window.setTimeout(() => setShareStatus('idle'), 2000);
  }

  const shareLabel =
    shareStatus === 'copied'
      ? 'Link copied'
      : shareStatus === 'shared'
        ? 'Shared'
        : shareStatus === 'failed'
          ? 'Share failed'
          : 'Share';

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-4">
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1 rounded-full py-1 font-label text-label-md text-on-surface-variant transition-colors duration-[120ms] ease-out hover:text-on-surface"
        >
          <ArrowLeft aria-hidden="true" className="size-[18px]" />
          Back to feed
        </Link>
      </div>

      <section aria-label="Video player">
        <YouTubePlayerView videoId={video.id} />
      </section>

      <section className="flex flex-col gap-4 pt-1">
        <h1 className="font-headline text-headline-md text-on-surface text-balance">
          {video.title}
        </h1>

        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-outline-variant pb-4">
          <div className="flex min-w-0 items-center gap-2">
            <div
              aria-hidden="true"
              className="flex size-10 shrink-0 items-center justify-center rounded-full border border-outline-variant bg-surface-high font-title text-title-md text-on-surface"
            >
              {video.channelTitle.charAt(0).toUpperCase()}
            </div>
            <div className="flex min-w-0 flex-col">
              <span className="truncate font-title text-title-md text-on-surface">
                {video.channelTitle}
              </span>
              {views ? (
                <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                  {views}
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleShare}
              className={buttonStyles({ variant: 'secondary', size: 'sm' })}
            >
              <Share2 aria-hidden="true" className="size-[18px]" />
              <span>{shareLabel}</span>
            </button>
          </div>
        </div>

        <p className="sr-only" aria-live="polite">
          {shareStatus === 'copied'
            ? 'Link copied to clipboard.'
            : shareStatus === 'shared'
              ? 'Video shared.'
              : shareStatus === 'failed'
                ? 'Sharing failed in this browser.'
                : ''}
        </p>

        {video.description ? (
          <article className="flex flex-col gap-2 rounded-md border border-outline-variant bg-surface-low p-4">
            <p className="max-w-prose whitespace-pre-line break-words font-body text-body-md text-on-surface-variant text-pretty">
              {video.description}
            </p>
          </article>
        ) : null}
      </section>
    </div>
  );
}
