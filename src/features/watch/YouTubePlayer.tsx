'use client';

import dynamic from 'next/dynamic';
import type { ReactNode } from 'react';
import type { YouTubeProps, YouTubePlayer } from 'react-youtube';

const YouTube = dynamic(() => import('react-youtube').then((module) => module.default), {
  ssr: false,
});

export interface YouTubePlayerProps {
  videoId: string;
  title: string;
  onReady?: (player: YouTubePlayer) => void;
  onStateChange?: (state: number, player: YouTubePlayer) => void;
  onError?: (code: number, player: YouTubePlayer) => void;
  children?: ReactNode;
}

export function allowIframeAutoplay(player: YouTubePlayer) {
  try {
    const iframe = player.getIframe();
    iframe.setAttribute(
      'allow',
      'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'
    );
  } catch {
    // The player still works without the explicit allow attribute.
  }
}

function createOptions(): YouTubeProps['opts'] {
  return {
    width: '100%',
    height: '100%',
    host: 'https://www.youtube-nocookie.com',
    playerVars: {
      autoplay: 1,
      controls: 1,
      disablekb: 1,
      fs: 1,
      iv_load_policy: 3,
      modestbranding: 1,
      playsinline: 1,
      rel: 0,
      origin: typeof window === 'undefined' ? undefined : window.location.origin,
    },
  };
}

export function YouTubePlayerView({
  videoId,
  title,
  onReady,
  onStateChange,
  onError,
  children,
}: YouTubePlayerProps) {
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-md border border-outline-variant bg-[#0E1015] [&>div]:h-full [&>div]:w-full [&_iframe]:h-full [&_iframe]:w-full">
      <YouTube
        videoId={videoId}
        title={title}
        opts={createOptions()}
        className="h-full w-full"
        onReady={(event) => {
          allowIframeAutoplay(event.target);
          onReady?.(event.target);
        }}
        onStateChange={(event) => {
          onStateChange?.(event.data, event.target);
        }}
        onError={(event) => {
          onError?.(event.data, event.target);
        }}
      />
      {children}
    </div>
  );
}
