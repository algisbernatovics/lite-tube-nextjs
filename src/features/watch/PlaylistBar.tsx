'use client';

import { ListVideo, SkipBack, SkipForward } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import type { PlaybackMode } from '@/lib/watch-url';

const MODES: Array<{ value: PlaybackMode; label: string }> = [
  { value: 'none', label: 'None' },
  { value: 'repeat', label: 'Repeat' },
  { value: 'shuffle', label: 'Shuffle' },
];

export function PlaylistBar({
  title,
  href,
  positionLabel,
  mode,
  onModeChange,
  onPrevious,
  onNext,
  canPrevious,
  canNext,
}: {
  title: string;
  href: string;
  positionLabel: string | null;
  mode: PlaybackMode;
  onModeChange: (mode: PlaybackMode) => void;
  onPrevious: () => void;
  onNext: () => void;
  canPrevious: boolean;
  canNext: boolean;
}) {
  return (
    <section
      aria-label="Playlist playback controls"
      className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-outline-variant bg-surface-low px-4 py-2.5"
    >
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <Link
          href={href}
          className="inline-flex min-w-0 items-center gap-1 rounded-sm text-on-surface transition-colors duration-[120ms] ease-out hover:text-primary"
        >
          <ListVideo aria-hidden="true" className="size-[18px] shrink-0 text-primary" />
          <span className="truncate font-title text-title-md">{title}</span>
        </Link>
        {positionLabel ? (
          <span className="rounded-full bg-surface-container px-2.5 py-0.5 font-mono text-mono-sm text-on-surface-variant tabular-nums">
            {positionLabel}
          </span>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Previous video in playlist"
            onClick={onPrevious}
            disabled={!canPrevious}
            className="inline-flex size-8 items-center justify-center rounded-full border border-outline-variant bg-surface-container text-on-surface transition-colors duration-[120ms] ease-out hover:bg-surface-high disabled:pointer-events-none disabled:opacity-40"
          >
            <SkipBack aria-hidden="true" className="size-[18px]" />
          </button>
          <button
            type="button"
            aria-label="Next video in playlist"
            onClick={onNext}
            disabled={!canNext}
            className="inline-flex size-8 items-center justify-center rounded-full border border-outline-variant bg-surface-container text-on-surface transition-colors duration-[120ms] ease-out hover:bg-surface-high disabled:pointer-events-none disabled:opacity-40"
          >
            <SkipForward aria-hidden="true" className="size-[18px]" />
          </button>
        </div>

        <div
          role="group"
          aria-label="Playback mode"
          className="inline-flex items-center rounded-full border border-outline-variant bg-surface-container p-0.5"
        >
          {MODES.map((option) => {
            const selected = mode === option.value;

            return (
              <button
                key={option.value}
                type="button"
                data-playback-mode={option.value}
                aria-pressed={selected}
                onClick={() => onModeChange(option.value)}
                className={cn(
                  'rounded-full px-3 py-1 font-label text-label-md transition-colors duration-[120ms] ease-out',
                  selected
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
