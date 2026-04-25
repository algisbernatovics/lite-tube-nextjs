"use client";

import type { ReactNode } from 'react';
import YouTube, { YouTubeProps } from 'react-youtube';

export default function Player({
  videoId,
  onEnded,
  overlay,
}: {
  videoId: string;
  onEnded?: () => void;
  overlay?: ReactNode;
}) {
  const onReady: YouTubeProps['onReady'] = (event) => {
    event.target.playVideo();
  };

  const onStateChange: YouTubeProps['onStateChange'] = (event) => {
    if (event.data === 0) {
      onEnded?.();
    }
  };

  const opts: YouTubeProps['opts'] = {
    width: '100%',
    height: '100%',
    playerVars: {
      autoplay: 1,
      rel: 0,
      modestbranding: 1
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
      {overlay ? <div className="absolute inset-0 z-10">{overlay}</div> : null}
    </div>
  );
}
