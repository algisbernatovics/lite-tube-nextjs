"use client";

import { useEffect, useState } from 'react';
import Player from '@/components/Player';
import { useFavorites, VideoSnippet } from '@/lib/useFavorites';
import { Heart, Share2 } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface WatchVideo {
  snippet: {
    title: string;
    description: string;
    channelTitle: string;
    thumbnails: {
      high?: { url: string };
      default?: { url: string };
    };
  };
  statistics: {
    viewCount: string;
  };
}

interface SearchItem {
  id?: {
    videoId?: string;
  };
  snippet?: {
    title: string;
    channelTitle: string;
    publishedAt?: string;
    thumbnails: {
      high?: { url: string };
      medium?: { url: string };
      default?: { url: string };
    };
  };
}

interface SearchResponse {
  items?: SearchItem[];
  error?: string;
}

export default function WatchClient({ videoId, query }: { videoId: string, query?: string }) {
  const [video, setVideo] = useState<WatchVideo | null>(null);
  const [loading, setLoading] = useState(true);
  const [shareStatus, setShareStatus] = useState('');
  const [relatedVideoIds, setRelatedVideoIds] = useState<string[]>([]);
  const { toggleFavorite, isFavorite } = useFavorites();
  const router = useRouter();

  useEffect(() => {
    fetch(`/api/video-info?id=${videoId}`)
      .then(res => res.json())
      .then(data => {
        if (!data.error) setVideo(data);
      })
      .finally(() => setLoading(false));
  }, [videoId]);

  useEffect(() => {
    if (!query) {
      return;
    }

    let cancelled = false;

    fetch(`/api/search?q=${encodeURIComponent(query)}`)
      .then(res => res.json())
      .then((data: SearchResponse) => {
        if (cancelled || !data.items) {
          return;
        }

        const items = data.items
          .filter((item): item is SearchItem & { id: { videoId: string }; snippet: NonNullable<SearchItem['snippet']> } => (
            typeof item.id?.videoId === 'string' &&
            Boolean(item.snippet)
          ))
          .map((item) => item.id.videoId);

        setRelatedVideoIds(items);
      })
      .catch(() => {
        if (!cancelled) {
          setRelatedVideoIds([]);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [query]);

  const nextVideoId = (() => {
    if (!query || relatedVideoIds.length === 0) {
      return null;
    }

    const index = relatedVideoIds.indexOf(videoId);

    if (index >= 0) {
      return relatedVideoIds[index + 1] ?? null;
    }

    return relatedVideoIds.find((id) => id !== videoId) ?? null;
  })();

  useEffect(() => {
    if (!query || !nextVideoId) {
      return;
    }

    router.prefetch(`/watch?v=${nextVideoId}&q=${encodeURIComponent(query)}`);
  }, [nextVideoId, query, router]);

  const handleEnded = () => {
    if (!query || !nextVideoId) {
      return;
    }

    router.replace(`/watch?v=${nextVideoId}&q=${encodeURIComponent(query)}`);
  };

  const handleShare = async () => {
    const url = window.location.href;
    const shareData = {
      title: video?.snippet?.title || 'Watch on LiteTube',
      text: video?.snippet?.channelTitle
        ? `Watch ${video.snippet.title} from ${video.snippet.channelTitle}`
        : 'Watch this video on LiteTube',
      url,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
        setShareStatus('Share dialog opened.');
        return;
      }

      await navigator.clipboard.writeText(url);
      setShareStatus('Link copied to clipboard.');
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        setShareStatus('');
        return;
      }

      setShareStatus('Sharing failed on this browser.');
    }
  };

  useEffect(() => {
    if (!shareStatus) {
      return;
    }

    const timeout = window.setTimeout(() => setShareStatus(''), 2500);

    return () => window.clearTimeout(timeout);
  }, [shareStatus]);

  if (loading) return null; // handled by suspense fallback basically
  if (!video) return <div className="text-center py-10">Video not found.</div>;

  const isFav = isFavorite(videoId);

  const snippet: VideoSnippet = {
    id: videoId,
    title: video.snippet.title,
    thumbnail:
      video.snippet.thumbnails.high?.url ||
      video.snippet.thumbnails.default?.url ||
      `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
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
              <button 
                onClick={handleShare}
                className="flex items-center gap-2 px-4 py-2 rounded-full bg-surface hover:bg-surface-hover transition-colors"
                type="button"
               >
                <Share2 className="w-5 h-5" />
                Share
              </button>
            </div>
          </div>

          {shareStatus ? (
            <p className="text-sm text-foreground/60" aria-live="polite">
              {shareStatus}
            </p>
          ) : null}

          <div className="bg-surface rounded-2xl p-4 text-sm text-foreground/80 whitespace-pre-wrap">
            {video.snippet.description || "No description provided."}
          </div>
        </div>
      </div>
      
      {/* Sidebar for next videos could go here, omitting for now to keep it clean */}
    </div>
  );
}
