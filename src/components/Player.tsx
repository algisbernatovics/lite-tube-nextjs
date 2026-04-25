"use client";

import YouTube, { YouTubeProps } from 'react-youtube';

export default function Player({ videoId, onEnded }: { videoId: string, onEnded?: () => void }) {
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
         onEnd={onEnded}
         onStateChange={onStateChange}
         className="w-full h-full"
      />
    </div>
  );
}
