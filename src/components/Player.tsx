"use client";

import { useRef, useEffect } from 'react';

export default function Player({ videoId, onEnded }: { videoId: string, onEnded?: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    // Reset video on change
    if (videoRef.current) {
      videoRef.current.load();
      
      const playPromise = videoRef.current.play();
      if (playPromise !== undefined) {
        playPromise.catch(e => {
          if (e.name !== 'AbortError') {
            console.error("Auto-play blocked by browser:", e);
          }
        });
      }
    }
  }, [videoId]);

  return (
    <div className="w-full aspect-video bg-black rounded-2xl overflow-hidden relative shadow-2xl ring-1 ring-border group">
      <video
        ref={videoRef}
        controls
        autoPlay
        onEnded={onEnded}
        className="w-full h-full object-contain outline-none"
        src={`/api/stream?id=${videoId}`}
      >
        Your browser does not support the video tag.
      </video>
    </div>
  );
}
