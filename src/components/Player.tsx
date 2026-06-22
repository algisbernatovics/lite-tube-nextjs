"use client";

import { useEffect, useRef } from 'react';
import YouTube, { YouTubePlayer, YouTubeProps } from 'react-youtube';

export default function Player({
  videoId,
  nextVideoId,
  onAdvance,
}: {
  videoId: string;
  nextVideoId?: string;
  onAdvance?: (videoId: string) => void;
}) {
  const advanceTriggeredRef = useRef(false);
  const endPausedRef = useRef(false);
  const pollingRef = useRef<number | null>(null);
  const playAttemptsRef = useRef(0);
  const playRetryRef = useRef<number | null>(null);
  const loadedVideoIdRef = useRef(videoId);

  const clearPolling = () => {
    if (pollingRef.current) {
      window.clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
  };

  const clearPlayRetry = () => {
    if (playRetryRef.current) {
      window.clearTimeout(playRetryRef.current);
      playRetryRef.current = null;
    }
  };

  useEffect(() => {
    advanceTriggeredRef.current = false;
    endPausedRef.current = false;
    playAttemptsRef.current = 0;
    loadedVideoIdRef.current = videoId;
    clearPolling();
    clearPlayRetry();

    return () => {
      clearPolling();
      clearPlayRetry();
    };
  }, [videoId]);

  const allowIframeAutoplay = async (player: YouTubePlayer) => {
    try {
      const iframe = await player.getIframe();
      iframe.setAttribute(
        'allow',
        'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'
      );
    } catch {
      // Playback can still work if the iframe is not available yet.
    }
  };

  const schedulePlayStateCheck = (player: YouTubePlayer) => {
    clearPlayRetry();
    playRetryRef.current = window.setTimeout(async () => {
      try {
        const state = await player.getPlayerState();

        if (state !== 1) {
          void playLoadedVideo(player);
        }
      } catch {
        void playLoadedVideo(player);
      }
    }, 450);
  };

  const playLoadedVideo = async (player: YouTubePlayer) => {
    if (playAttemptsRef.current >= 6) {
      return;
    }

    playAttemptsRef.current += 1;

    await allowIframeAutoplay(player);

    try {
      await player.unMute();
      await player.playVideo();
      schedulePlayStateCheck(player);
    } catch {
      playRetryRef.current = window.setTimeout(() => {
        void playLoadedVideo(player);
      }, 300);
    }
  };

  const loadNextVideo = async (player: YouTubePlayer, targetVideoId: string) => {
    clearPlayRetry();
    playAttemptsRef.current = 0;
    await allowIframeAutoplay(player);

    try {
      await player.loadVideoById(targetVideoId);
    } catch {
      return;
    }

    await playLoadedVideo(player);
  };

  const advanceToNextVideo = (player: YouTubePlayer) => {
    if (!nextVideoId || advanceTriggeredRef.current) {
      return;
    }

    advanceTriggeredRef.current = true;
    loadedVideoIdRef.current = nextVideoId;
    clearPolling();
    onAdvance?.(nextVideoId);
    void loadNextVideo(player, nextVideoId);
  };

  const startEndPolling = (player: YouTubePlayer) => {
    clearPolling();
    pollingRef.current = window.setInterval(() => {
      const duration = player.getDuration();
      const currentTime = player.getCurrentTime();

      if (!duration || advanceTriggeredRef.current) {
        return;
      }

      if (duration - currentTime <= 1.25) {
        if (nextVideoId) {
          advanceToNextVideo(player);
          return;
        }

        // Avoid YouTube's related-video end screen when there is no queue item.
        endPausedRef.current = true;
        player.pauseVideo();
        clearPolling();
      }
    }, 250);
  };

  const onStateChange: YouTubeProps['onStateChange'] = (event) => {
    if (event.data === 1) {
      clearPlayRetry();
      playAttemptsRef.current = 6;
      advanceTriggeredRef.current = false;
      clearPolling();

      if (endPausedRef.current) {
        endPausedRef.current = false;
        try {
          event.target.seekTo(0, true);
        } catch {
          // seekTo can fail if the player is not ready yet.
        }

        // Wait for seek before re-arming end detection; otherwise we pause again immediately.
        window.setTimeout(() => startEndPolling(event.target), 300);
        return;
      }

      startEndPolling(event.target);
      return;
    }

    if (event.data !== 3) {
      clearPolling();
    }

    if (loadedVideoIdRef.current !== videoId && (event.data === -1 || event.data === 5)) {
      clearPlayRetry();
      playRetryRef.current = window.setTimeout(() => {
        void playLoadedVideo(event.target);
      }, 250);
    }

    if (event.data === 0) {
      if (advanceTriggeredRef.current) {
        return;
      }

      if (!nextVideoId) {
        endPausedRef.current = true;
      }

      advanceToNextVideo(event.target);
    }
  };

  const onReady: YouTubeProps['onReady'] = (event) => {
    void allowIframeAutoplay(event.target);
  };

  const opts: YouTubeProps['opts'] = {
    width: '100%',
    height: '100%',
    host: 'https://www.youtube-nocookie.com',
    playerVars: {
      autoplay: 0,
      controls: 1,
      disablekb: 1,
      fs: 1,
      iv_load_policy: 3,
      origin: typeof window === 'undefined' ? undefined : window.location.origin,
      rel: 0,
      modestbranding: 1,
      playsinline: 1,
    },
  };

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-panel border border-border-soft bg-background shadow-panel ring-1 ring-border/70 [&>div]:h-full [&>div]:w-full [&_iframe]:h-full [&_iframe]:w-full">
      <YouTube 
         videoId={videoId} 
         opts={opts} 
         onReady={onReady}
         onStateChange={onStateChange}
         className="w-full h-full"
      />
    </div>
  );
}
