"use client";

import { useEffect, useState } from 'react';
import Player from '@/components/Player';
import { useFavorites, VideoSnippet } from '@/lib/useFavorites';
import { Heart, Share2 } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function WatchClient({ videoId, query }: { videoId: string, query?: string }) {
  const [video, setVideo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { toggleFavorite, isFavorite, loaded } = useFavorites();
  const router = useRouter();

  useEffect(() => {
    setLoading(true);
    fetch(`/api/video-info?id=${videoId}`)
      .then(res => res.json())
      .then(data => {
        if (!data.error) setVideo(data);
      })
      .finally(() => setLoading(false));
  }, [videoId]);

  const handleEnded = async () => {
    // Implement auto-play next logic
    if (query) {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        const data = await res.json();
        if (data.items) {
          const index = data.items.findIndex((item: any) => item.id?.videoId === videoId);
          if (index !== -1 && index + 1 < data.items.length) {
            const nextVideoId = data.items[index + 1].id.videoId;
            router.push(`/watch?v=${nextVideoId}&q=${encodeURIComponent(query)}`);
          }
        }
      } catch (e) {
        console.error("Auto-play failed", e);
      }
    }
  };

  if (loading) return null; // handled by suspense fallback basically
  if (!video) return <div className="text-center py-10">Video not found.</div>;

  const isFav = isFavorite(videoId);

  const snippet: VideoSnippet = {
    id: videoId,
    title: video.snippet.title,
    thumbnail: video.snippet.thumbnails.high?.url || video.snippet.thumbnails.default?.url,
    channelTitle: video.snippet.channelTitle,
  };

  return (
    <div className="max-w-6xl mx-auto flex flex-col lg:flex-row gap-8">
      <div className="flex-1 space-y-6">
        <Player videoId={videoId} onEnded={handleEnded} />
        
        <div className="flex flex-col gap-4">
          <h1 className="text-xl md:text-2xl font-bold tracking-tight leading-tight">
            {video.snippet.title}
          </h1>
          
          <div className="flex items-center justify-between pb-4 border-b border-border">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-surface-hover flex items-center justify-center font-bold text-foreground overflow-hidden">
                {video.snippet.channelTitle.charAt(0)}
              </div>
              <div className="flex flex-col">
                <span className="font-semibold">{video.snippet.channelTitle}</span>
                <span className="text-xs text-foreground/60">
                  {parseInt(video.statistics.viewCount).toLocaleString()} views
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {loaded && (
                <button 
                  onClick={() => toggleFavorite(snippet)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full transition-colors ${
                    isFav 
                      ? 'bg-primary/10 text-primary hover:bg-primary/20' 
                      : 'bg-surface hover:bg-surface-hover text-foreground'
                  }`}
                >
                  <Heart className={`w-5 h-5 ${isFav ? 'fill-primary' : ''}`} />
                  {isFav ? 'Saved' : 'Save'}
                </button>
              )}
              <button 
                onClick={() => navigator.clipboard.writeText(window.location.href)}
                className="flex items-center gap-2 px-4 py-2 rounded-full bg-surface hover:bg-surface-hover transition-colors"
               >
                <Share2 className="w-5 h-5" />
                Share
              </button>
            </div>
          </div>

          <div className="bg-surface rounded-2xl p-4 text-sm text-foreground/80 whitespace-pre-wrap">
            {video.snippet.description || "No description provided."}
          </div>
        </div>
      </div>
      
      {/* Sidebar for next videos could go here, omitting for now to keep it clean */}
    </div>
  );
}
