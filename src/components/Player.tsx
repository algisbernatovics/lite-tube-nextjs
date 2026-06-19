"use client";

import { useEffect, useRef } from 'react';
import YouTube, { YouTubeProps } from 'react-youtube';

export default function Player({
  videoId,
  onEnded,
}: {
  videoId: string;
  onEnded?: () => void;
}) {
  const advanceTriggeredRef = useRef(false);
  const pollingRef = useRef<number | null>(null);

  const clearPolling = () => {
    if (pollingRef.current) {
      window.clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
  };

  useEffect(() => {
    advanceTriggeredRef.current = false;
    clearPolling();

    return () => {
      clearPolling();
    };
  }, [videoId]);

  const onReady: YouTubeProps['onReady'] = (event) => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!prefersReducedMotion) {
      event.target.playVideo();
    }
  };

  const onStateChange: YouTubeProps['onStateChange'] = (event) => {
    if (event.data === 1) {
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

    if (event.data === 0) {
      if (advanceTriggeredRef.current) {
        return;
      }

      advanceTriggeredRef.current = true;
      onEnded?.();
    }
  };

  const opts: YouTubeProps['opts'] = {
    width: '100%',
    height: '100%',
    host: 'https://www.youtube-nocookie.com',
    playerVars: {
      autoplay: 0,
      controls: 1,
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
        title="YouTube video player"
      />
    </div>
  );
}
