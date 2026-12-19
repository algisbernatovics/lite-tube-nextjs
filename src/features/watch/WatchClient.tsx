'use client';

import { ArrowLeft, ExternalLink, RotateCcw, Share2 } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { YouTubePlayer } from 'react-youtube';
import { buttonStyles } from '@/components/ui/button';
import { SaveButton } from '@/features/favorites/SaveButton';
import { useFavorites } from '@/features/favorites/store';
import { formatDuration, formatViewCount } from '@/lib/youtube/input';
import type { VideoDetails } from '@/lib/youtube/types';
import {
  buildWatchHref,
  type PlaybackMode,
} from '@/lib/watch-url';
import { parseChapters, type Chapter } from './chapters';
import { findNextPlayableTrack, getNextTrackId, getPreviousTrackId } from './playback';
import { PlaylistBar } from './PlaylistBar';
import { shareOrCopy } from './share';
import { allowIframeAutoplay, YouTubePlayerView } from './YouTubePlayer';

type ShareStatus = 'idle' | 'copied' | 'shared' | 'failed';
type MetadataStatus = 'ready' | 'loading' | 'error';
export type WatchPlaylistContext =
  | { kind: 'favorites' }
  | { kind: 'youtube'; id: string; title: string };

const YOUTUBE_STATE_ENDED = 0;
const EMBED_BLOCKED_ERROR_CODES = new Set([100, 101, 150]);

function ChaptersPanel({
  chapters,
  onSeek,
}: {
  chapters: Chapter[];
  onSeek: (seconds: number) => void;
}) {
  const [expanded, setExpanded] = useState(false);

  if (chapters.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-2 border-t border-outline-variant pt-2">
      <div>
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls="chapter-list"
          onClick={() => setExpanded((value) => !value)}
          className="rounded-sm font-label text-label-md text-primary hover:underline"
        >
          {expanded ? 'Hide chapters' : 'Show chapters'}
        </button>
      </div>

      {expanded ? (
        <div id="chapter-list" className="grid grid-cols-1 gap-1 sm:grid-cols-2">
          {chapters.map((chapter, index) => (
            <button
              key={`${chapter.seconds}-${index}`}
              type="button"
              onClick={() => onSeek(chapter.seconds)}
              className="flex min-w-0 items-baseline gap-2 rounded-sm px-1 py-0.5 text-left font-mono text-mono-sm text-on-surface-variant tabular-nums transition-colors duration-[120ms] ease-out hover:bg-surface-container hover:text-on-surface"
            >
              <span className="shrink-0">{formatDuration(chapter.seconds)}</span>
              <span className="truncate font-body">{chapter.label}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function WatchClient({
  initialVideo,
  query,
  playlist,
  queueIds,
  initialMode = 'none',
}: {
  initialVideo: VideoDetails;
  query?: string;
  playlist?: WatchPlaylistContext;
  queueIds: string[];
  initialMode?: PlaybackMode;
}) {
  const [video, setVideo] = useState<VideoDetails | null>(initialVideo);
  const [currentVideoId, setCurrentVideoId] = useState(initialVideo.id);
  const [ended, setEnded] = useState(false);
  const [metadataStatus, setMetadataStatus] = useState<MetadataStatus>('ready');
  const [shareStatus, setShareStatus] = useState<ShareStatus>('idle');
  const [mode, setMode] = useState<PlaybackMode>(initialMode);
  const [shuffleOrder, setShuffleOrder] = useState<string[] | null>(null);
  const [skippedNotice, setSkippedNotice] = useState<string | null>(null);
  const [playerFailure, setPlayerFailure] = useState<{ code: number } | null>(null);
  const playerRef = useRef<YouTubePlayer | null>(null);
  const shareTimerRef = useRef<number | null>(null);
  const skippedNoticeTimerRef = useRef<number | null>(null);
  const metadataRequestRef = useRef(0);
  const failedVideoIdsRef = useRef<Set<string>>(new Set());
  const { favorites } = useFavorites();

  useEffect(() => {
    return () => {
      if (shareTimerRef.current != null) {
        window.clearTimeout(shareTimerRef.current);
      }

      if (skippedNoticeTimerRef.current != null) {
        window.clearTimeout(skippedNoticeTimerRef.current);
      }
    };
  }, []);

  const effectiveQueueIds =
    playlist?.kind === 'favorites' ? favorites.map((favorite) => favorite.id) : queueIds;
  const listParam =
    playlist?.kind === 'favorites'
      ? 'favorites'
      : playlist?.kind === 'youtube'
        ? playlist.id
        : undefined;
  const playlistTitle =
    playlist?.kind === 'favorites' ? 'Favorites' : playlist?.kind === 'youtube' ? playlist.title : null;
  const playlistHref =
    playlist?.kind === 'favorites'
      ? '/favorites'
      : playlist?.kind === 'youtube'
        ? `/playlist?list=${encodeURIComponent(playlist.id)}`
        : '/';
  const playbackRequest = {
    queueIds: effectiveQueueIds,
    currentId: currentVideoId,
    mode,
    shuffleOrder,
  };
  const nextStep = getNextTrackId(playbackRequest);
  const previousVideoId = getPreviousTrackId(playbackRequest);
  const playlistIndex = effectiveQueueIds.indexOf(currentVideoId);
  const positionLabel =
    playlistIndex >= 0 ? `${playlistIndex + 1} of ${effectiveQueueIds.length}` : null;
  const chapters = video ? parseChapters(video.description) : [];
  const views = formatViewCount(video?.viewCount);
  const backHref =
    playlist?.kind === 'favorites'
      ? '/favorites'
      : playlist?.kind === 'youtube'
        ? playlistHref
        : query
          ? `/?q=${encodeURIComponent(query)}`
          : '/';
  const youtubeWatchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(currentVideoId)}${
    playlist?.kind === 'youtube'
      ? `&list=${encodeURIComponent(playlist.id)}`
      : ''
  }`;

  function showSkippedNotice(title: string) {
    if (skippedNoticeTimerRef.current != null) {
      window.clearTimeout(skippedNoticeTimerRef.current);
    }

    setSkippedNotice(title);
    skippedNoticeTimerRef.current = window.setTimeout(
      () => setSkippedNotice(null),
      5000
    );
  }

  function loadNextVideo(
    targetVideoId: string,
    player: YouTubePlayer,
    nextShuffleOrder: string[] | null = shuffleOrder
  ) {
    if (nextShuffleOrder !== shuffleOrder) {
      setShuffleOrder(nextShuffleOrder);
    }

    setEnded(false);
    setPlayerFailure(null);
    setShareStatus('idle');
    setCurrentVideoId(targetVideoId);
    setVideo(null);
    setMetadataStatus('loading');

    allowIframeAutoplay(player);

    try {
      Promise.resolve(player.loadVideoById(targetVideoId)).catch(() => {
        // The title can still be opened through the next queue item if playback fails.
      });
    } catch {
      // Keep the watch page usable even if the player rejects the command.
    }

    window.history.replaceState(
      null,
      '',
      buildWatchHref({ videoId: targetVideoId, query, playlist: listParam, mode })
    );

    const requestId = metadataRequestRef.current + 1;
    metadataRequestRef.current = requestId;

    fetch(`/api/videos/${encodeURIComponent(targetVideoId)}`)
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`Video metadata request failed with ${response.status}`);
        }

        return (await response.json()) as VideoDetails;
      })
      .then((nextVideo) => {
        if (metadataRequestRef.current !== requestId) {
          return;
        }

        setVideo(nextVideo);
        setMetadataStatus('ready');
      })
      .catch(() => {
        if (metadataRequestRef.current !== requestId) {
          return;
        }

        setMetadataStatus('error');
      });
  }

  function handleStateChange(state: number, player: YouTubePlayer) {
    if (state !== YOUTUBE_STATE_ENDED) {
      return;
    }

    const step = getNextTrackId(playbackRequest);

    if (step.videoId) {
      loadNextVideo(step.videoId, player, step.shuffleOrder);
      return;
    }

    setEnded(true);
  }

  function handleNext() {
    const player = playerRef.current;

    if (!player) {
      return;
    }

    const step = getNextTrackId(playbackRequest);

    if (step.videoId) {
      loadNextVideo(step.videoId, player, step.shuffleOrder);
    }
  }

  function handlePrevious() {
    const player = playerRef.current;

    if (!player || !previousVideoId) {
      return;
    }

    loadNextVideo(previousVideoId, player);
  }

  function handlePlayerError(code: number, player?: YouTubePlayer) {
    if (!EMBED_BLOCKED_ERROR_CODES.has(code)) {
      setEnded(false);
      setPlayerFailure({ code });
      return;
    }

    failedVideoIdsRef.current.add(currentVideoId);
    const step = findNextPlayableTrack(playbackRequest, failedVideoIdsRef.current);
    const targetPlayer = player ?? playerRef.current;

    if (
      step.videoId &&
      step.videoId !== currentVideoId &&
      targetPlayer
    ) {
      showSkippedNotice(video?.title ?? currentVideoId);
      loadNextVideo(step.videoId, targetPlayer, step.shuffleOrder);
      return;
    }

    setEnded(false);
    setPlayerFailure({ code });
  }

  function handleModeChange(nextMode: PlaybackMode) {
    setMode(nextMode);
    setShuffleOrder(null);
    setShareStatus('idle');
    window.history.replaceState(
      null,
      '',
      buildWatchHref({ videoId: currentVideoId, query, playlist: listParam, mode: nextMode })
    );
  }

  function handleReplay() {
    setEnded(false);
    const player = playerRef.current;

    if (!player) {
      return;
    }

    try {
      player.seekTo(0, true);
      Promise.resolve(player.playVideo()).catch(() => {
        // The player's own controls remain available if autoplay is blocked.
      });
    } catch {
      // The player's own controls remain available if replay fails.
    }
  }

  function handleSeek(seconds: number) {
    const player = playerRef.current;

    if (!player) {
      return;
    }

    try {
      player.seekTo(seconds, true);
      Promise.resolve(player.playVideo()).catch(() => {});
    } catch {
      // The chapter link is harmless if the player is not ready yet.
    }
  }

  async function handleShare() {
    if (shareTimerRef.current != null) {
      window.clearTimeout(shareTimerRef.current);
    }

    try {
      const outcome = await shareOrCopy({
        url: window.location.href,
        title: video?.title ?? 'Watch on LiteTube',
        text: video
          ? `Watch ${video.title} from ${video.channelTitle}`
          : 'Watch this video on LiteTube',
      });

      if (outcome === 'cancelled') {
        return;
      }

      setShareStatus(outcome);
    } catch {
      setShareStatus('failed');
    }

    shareTimerRef.current = window.setTimeout(() => setShareStatus('idle'), 2000);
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
          href={backHref}
          className="inline-flex items-center gap-1 rounded-full py-1 font-label text-label-md text-on-surface-variant transition-colors duration-[120ms] ease-out hover:text-on-surface"
        >
          <ArrowLeft aria-hidden="true" className="size-[18px]" />
          Back to feed
        </Link>
      </div>

      <section aria-label="Video player">
        <YouTubePlayerView
          videoId={initialVideo.id}
          title={video?.title ?? 'Video player'}
          onReady={(player) => {
            playerRef.current = player;
          }}
          onStateChange={handleStateChange}
          onError={handlePlayerError}
        >
          {playerFailure ? (
            <div
              role="alert"
              className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-[#0E1015]/95 px-4 text-center text-[#F3F4F6]"
            >
              <p className="font-title text-title-lg">
                {EMBED_BLOCKED_ERROR_CODES.has(playerFailure.code)
                  ? "This video can't be embedded"
                  : 'Playback failed in this browser'}
              </p>
              <p className="max-w-sm font-body text-body-sm text-[#D1D5DB]">
                {EMBED_BLOCKED_ERROR_CODES.has(playerFailure.code)
                  ? 'It may be age-restricted or have embedding disabled by its owner.'
                  : 'Try reloading the page, or open the video on YouTube.'}
              </p>
              <a
                href={youtubeWatchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-flex items-center gap-2 rounded-full bg-[#FF544C] px-5 py-2 font-label text-label-lg text-[#1C0404] transition-transform duration-[120ms] ease-out hover:scale-105"
              >
                <ExternalLink aria-hidden="true" className="size-[18px]" />
                Watch on YouTube
              </a>
            </div>
          ) : ended ? (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#0E1015]/85 text-[#F3F4F6]">
              <button
                type="button"
                onClick={handleReplay}
                className="inline-flex items-center gap-2 rounded-full bg-[#FF544C] px-5 py-2.5 font-label text-label-lg text-[#1C0404] transition-transform duration-[120ms] ease-out hover:scale-105 active:scale-[0.98]"
              >
                <RotateCcw aria-hidden="true" className="size-[18px]" />
                Replay
              </button>
            </div>
          ) : null}
        </YouTubePlayerView>
      </section>

      {skippedNotice ? (
        <p
          role="status"
          aria-live="polite"
          className="rounded-md border border-outline-variant bg-surface-low px-4 py-2 font-body text-body-sm text-on-surface-variant"
        >
          Skipped <span className="text-on-surface">{skippedNotice}</span> because it can&apos;t be
          embedded.
        </p>
      ) : null}

      {playlist && playlistTitle ? (
        <PlaylistBar
          title={playlistTitle}
          href={playlistHref}
          positionLabel={positionLabel}
          mode={mode}
          onModeChange={handleModeChange}
          onPrevious={handlePrevious}
          onNext={handleNext}
          canPrevious={previousVideoId !== null}
          canNext={nextStep.videoId !== null}
        />
      ) : null}

      <section className="flex flex-col gap-4 pt-1">
        {video ? (
          <>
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
                <SaveButton video={video} />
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
          </>
        ) : (
          <div aria-live="polite" className="flex flex-col gap-3">
            {metadataStatus === 'error' ? (
              <p className="rounded-md border border-outline-variant bg-surface-low p-4 font-body text-body-md text-on-surface-variant">
                Details for the next video could not be loaded. Playback can continue.
              </p>
            ) : (
              <>
                <span className="sr-only">Loading video details</span>
                <div className="h-7 w-2/3 animate-pulse rounded bg-surface-container" />
                <div className="flex items-center gap-2 pb-4">
                  <div className="size-10 animate-pulse rounded-full bg-surface-container" />
                  <div className="flex flex-col gap-1.5">
                    <div className="h-4 w-32 animate-pulse rounded bg-surface-container" />
                    <div className="h-3 w-20 animate-pulse rounded bg-surface-container" />
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        <p className="sr-only" aria-live="polite">
          {shareStatus === 'copied'
            ? 'Link copied to clipboard.'
            : shareStatus === 'shared'
              ? 'Video shared.'
              : shareStatus === 'failed'
                ? 'Sharing failed in this browser.'
                : ''}
        </p>

        {video && (video.description || chapters.length > 0) ? (
          <article className="flex flex-col gap-2 rounded-md border border-outline-variant bg-surface-low p-4">
            {video.description ? (
              <p className="max-w-prose whitespace-pre-line break-words font-body text-body-md text-on-surface-variant text-pretty">
                {video.description}
              </p>
            ) : null}
            <ChaptersPanel key={video.id} chapters={chapters} onSeek={handleSeek} />
          </article>
        ) : null}
      </section>
    </div>
  );
}
