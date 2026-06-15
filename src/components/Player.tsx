"use client";

import { useEffect, useRef } from 'react';
import YouTube, { YouTubePlayer, YouTubeProps } from 'react-youtube';

export default function Player({
  videoId,
  onEnded,
  autoPlay = false,
}: {
  videoId: string;
  onEnded?: () => void;
  autoPlay?: boolean;
}) {
  const advanceTriggeredRef = useRef(false);
  const pollingRef = useRef<number | null>(null);
  const autoPlayAttemptsRef = useRef(0);

  const clearPolling = () => {
    if (pollingRef.current) {
      window.clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
  };

  useEffect(() => {
    advanceTriggeredRef.current = false;
    autoPlayAttemptsRef.current = 0;
    clearPolling();

    return () => {
      clearPolling();
    };
  }, [videoId, autoPlay]);

  const startAutoPlay = async (player: YouTubePlayer) => {
    if (!autoPlay || autoPlayAttemptsRef.current >= 6) {
      return;
    }

    autoPlayAttemptsRef.current += 1;

    try {
      const iframe = await player.getIframe();
      iframe.setAttribute(
        'allow',
        'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'
      );
    } catch {
      // Playback can still work if the iframe is not available yet.
    }

    try {
      await player.loadVideoById(videoId);
      await player.playVideo();
    } catch {
      window.setTimeout(() => {
        void startAutoPlay(player);
      }, 300);
    }
  };

  const onStateChange: YouTubeProps['onStateChange'] = (event) => {
    if (event.data === 1) {
      autoPlayAttemptsRef.current = 6;
      clearPolling();
      pollingRef.current = window.setInterval(() => {
        const duration = event.target.getDuration();
        const currentTime = event.target.getCurrentTime();

        if (!duration || advanceTriggeredRef.current) {
          return;
        }

        if (duration - currentTime <= 1.25) {
          advanceTriggeredRef.current = true;
          clearPolling();
          onEnded?.();
        }
      }, 250);
      return;
    }

    if (event.data !== 3) {
      clearPolling();
    }

    if (autoPlay && (event.data === -1 || event.data === 2 || event.data === 5)) {
      window.setTimeout(() => {
        void startAutoPlay(event.target);
      }, 250);
    }

    if (event.data === 0) {
      if (advanceTriggeredRef.current) {
        return;
      }

      advanceTriggeredRef.current = true;
      onEnded?.();
    }
  };

  const onReady: YouTubeProps['onReady'] = (event) => {
    if (autoPlay) {
      void startAutoPlay(event.target);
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
    <div className="w-full aspect-video bg-black rounded-2xl overflow-hidden relative shadow-2xl ring-1 ring-border group [&>div]:w-full [&>div]:h-full [&_iframe]:w-full [&_iframe]:h-full">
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
