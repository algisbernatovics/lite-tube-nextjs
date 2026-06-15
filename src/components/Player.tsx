"use client";

import { useEffect, useRef } from 'react';
import YouTube, { YouTubePlayer, YouTubeProps } from 'react-youtube';

export default function Player({
  videoId,
  nextVideoId,
  onAdvance,
  autoPlay = false,
}: {
  videoId: string;
  nextVideoId?: string;
  onAdvance?: (videoId: string) => void;
  autoPlay?: boolean;
}) {
  const advanceTriggeredRef = useRef(false);
  const pollingRef = useRef<number | null>(null);
  const playAttemptsRef = useRef(0);
  const playRetryRef = useRef<number | null>(null);
  const mutedFallbackTriedRef = useRef(false);
  const initialAutoplayLoadedRef = useRef(false);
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
    playAttemptsRef.current = 0;
    mutedFallbackTriedRef.current = false;
    initialAutoplayLoadedRef.current = false;
    loadedVideoIdRef.current = videoId;
    clearPolling();
    clearPlayRetry();

    return () => {
      clearPolling();
      clearPlayRetry();
    };
  }, [videoId, autoPlay]);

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

  const schedulePlayStateCheck = (player: YouTubePlayer, allowMutedFallback: boolean) => {
    clearPlayRetry();
    playRetryRef.current = window.setTimeout(async () => {
      try {
        const state = await player.getPlayerState();

        if (state !== 1) {
          void playLoadedVideo(player, { allowMutedFallback });
        }
      } catch {
        void playLoadedVideo(player, { allowMutedFallback });
      }
    }, 450);
  };

  const playLoadedVideo = async (
    player: YouTubePlayer,
    { allowMutedFallback = false } = {}
  ) => {
    if (playAttemptsRef.current >= 6) {
      if (allowMutedFallback && !mutedFallbackTriedRef.current) {
        mutedFallbackTriedRef.current = true;
        playAttemptsRef.current = 0;

        try {
          await player.mute();
          await player.playVideo();
        } catch {
          return;
        }
      }

      return;
    }

    playAttemptsRef.current += 1;

    await allowIframeAutoplay(player);

    try {
      await player.unMute();
      await player.playVideo();
      schedulePlayStateCheck(player, allowMutedFallback);
    } catch {
      playRetryRef.current = window.setTimeout(() => {
        void playLoadedVideo(player, { allowMutedFallback });
      }, 300);
    }
  };

  const startInitialAutoplay = async (player: YouTubePlayer) => {
    if (initialAutoplayLoadedRef.current) {
      void playLoadedVideo(player, { allowMutedFallback: true });
      return;
    }

    initialAutoplayLoadedRef.current = true;
    playAttemptsRef.current = 0;
    loadedVideoIdRef.current = videoId;
    await allowIframeAutoplay(player);

    try {
      await player.unMute();
      await player.loadVideoById(videoId);
    } catch {
      // The created iframe may already have the video cued; still try to play it.
    }

    void playLoadedVideo(player, { allowMutedFallback: true });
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

  const onStateChange: YouTubeProps['onStateChange'] = (event) => {
    if (event.data === 1) {
      clearPlayRetry();
      playAttemptsRef.current = 6;
      mutedFallbackTriedRef.current = false;
      advanceTriggeredRef.current = false;
      clearPolling();
      pollingRef.current = window.setInterval(() => {
        const duration = event.target.getDuration();
        const currentTime = event.target.getCurrentTime();

        if (!duration || advanceTriggeredRef.current) {
          return;
        }

        if (duration - currentTime <= 1.25) {
          advanceToNextVideo(event.target);
        }
      }, 250);
      return;
    }

    if (event.data !== 3) {
      clearPolling();
    }

    if ((autoPlay || loadedVideoIdRef.current !== videoId) && (event.data === -1 || event.data === 5)) {
      clearPlayRetry();
      playRetryRef.current = window.setTimeout(() => {
        void playLoadedVideo(event.target, { allowMutedFallback: autoPlay && loadedVideoIdRef.current === videoId });
      }, 250);
    }

    if (event.data === 0) {
      if (advanceTriggeredRef.current) {
        return;
      }

      advanceToNextVideo(event.target);
    }
  };

  const onReady: YouTubeProps['onReady'] = (event) => {
    void allowIframeAutoplay(event.target);

    if (autoPlay) {
      void startInitialAutoplay(event.target);
    }
  };

  const opts: YouTubeProps['opts'] = {
    width: '100%',
    height: '100%',
    host: 'https://www.youtube-nocookie.com',
    playerVars: {
      autoplay: autoPlay ? 1 : 0,
      controls: 1,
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
