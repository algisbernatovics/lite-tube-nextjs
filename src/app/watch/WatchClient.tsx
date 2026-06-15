"use client";

import { useEffect, useState } from 'react';
import Player from '@/components/Player';
import { useFavorites, VideoSnippet } from '@/lib/useFavorites';
import { Heart, Share2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { formatViewCount, isYouTubeVideoId } from '@/lib/youtube-input';

type WatchPlaylist = 'favorites';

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

export default function WatchClient({
  videoId,
  query,
  playlist,
  initialVideo,
  autoPlay,
}: {
  videoId: string;
  query?: string;
  playlist?: WatchPlaylist;
  initialVideo: WatchVideo;
  autoPlay?: boolean;
}) {
  const [shareStatus, setShareStatus] = useState('');
  const [relatedVideoIds, setRelatedVideoIds] = useState<string[]>([]);
  const [currentVideoId, setCurrentVideoId] = useState(videoId);
  const [currentVideo, setCurrentVideo] = useState(initialVideo);
  const [playerVideoId] = useState(videoId);
  const { favorites, toggleFavorite, isFavorite } = useFavorites();
  const router = useRouter();
  const video = currentVideo;

  useEffect(() => {
    if (!query) {
      return;
    }

    let cancelled = false;

    const params = new URLSearchParams({ q: query });

    fetch(`/api/search?${params.toString()}`)
      .then(res => {
        if (!res.ok) {
          throw new Error('Unable to load related videos');
        }

        return res.json();
      })
      .then((data: SearchResponse) => {
        if (cancelled || !data.items) {
          return;
        }

        const items = data.items
          .filter((item): item is SearchItem & { id: { videoId: string }; snippet: NonNullable<SearchItem['snippet']> } => (
            isYouTubeVideoId(item.id?.videoId) &&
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

  const nextSearchVideoId = (() => {
    if (!query || relatedVideoIds.length === 0) {
      return null;
    }

    const index = relatedVideoIds.indexOf(currentVideoId);

    if (index >= 0) {
      return relatedVideoIds[index + 1] ?? null;
    }

    return relatedVideoIds.find((id) => id !== currentVideoId) ?? null;
  })();

  const nextFavoriteVideoId = (() => {
    if (playlist !== 'favorites' || favorites.length === 0) {
      return null;
    }

    const favoriteVideoIds = favorites.map((favorite) => favorite.id);
    const index = favoriteVideoIds.indexOf(currentVideoId);

    if (index >= 0) {
      return favoriteVideoIds[index + 1] ?? null;
    }

    return favoriteVideoIds.find((id) => id !== currentVideoId) ?? null;
  })();

  const nextVideoId = playlist === 'favorites' ? nextFavoriteVideoId : nextSearchVideoId;
  const createWatchUrl = (targetVideoId: string, shouldAutoPlay = false) => {
    const params = new URLSearchParams({ v: targetVideoId });

    if (playlist === 'favorites') {
      params.set('list', 'favorites');
    } else if (query) {
      params.set('q', query);
    }

    if (shouldAutoPlay) {
      params.set('autoplay', '1');
    }

    return `/watch?${params.toString()}`;
  };
  const nextVideoUrl = (() => {
    if (!nextVideoId) {
      return null;
    }

    return createWatchUrl(nextVideoId, true);
  })();

  useEffect(() => {
    if (!nextVideoUrl) {
      return;
    }

    router.prefetch(nextVideoUrl);
  }, [nextVideoUrl, router]);

  const handleAdvance = (advancedVideoId: string) => {
    setCurrentVideoId(advancedVideoId);
    setShareStatus('');
    window.history.replaceState(null, '', createWatchUrl(advancedVideoId, true));

    fetch(`/api/video-info?id=${encodeURIComponent(advancedVideoId)}`)
      .then(res => {
        if (!res.ok) {
          throw new Error('Unable to load video details');
        }

        return res.json();
      })
      .then((data: WatchVideo) => {
        setCurrentVideo(data);
      })
      .catch(() => {
        // Keep playback uninterrupted even if metadata refresh fails.
      });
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

  const isFav = isFavorite(currentVideoId);

  const snippet: VideoSnippet = {
    id: currentVideoId,
    title: video.snippet.title,
    thumbnail:
      video.snippet.thumbnails.high?.url ||
      video.snippet.thumbnails.default?.url ||
      `https://i.ytimg.com/vi/${currentVideoId}/hqdefault.jpg`,
    channelTitle: video.snippet.channelTitle,
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl min-w-0 flex-col gap-8">
      <div className="min-w-0 flex-1 space-y-6">
        <Player
          videoId={playerVideoId}
          nextVideoId={nextVideoId ?? undefined}
          onAdvance={handleAdvance}
          autoPlay={autoPlay}
        />
        
        <div className="flex min-w-0 flex-col gap-5 overflow-hidden rounded-panel border border-border-soft bg-surface/65 p-4 shadow-panel md:p-5">
          <h1 className="text-xl md:text-2xl font-bold tracking-tight leading-tight">
            {video.snippet.title}
          </h1>
          
          <div className="flex flex-col gap-4 border-b border-border-soft pb-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-3">
              <div aria-hidden="true" className="w-10 h-10 rounded-full bg-surface-hover flex items-center justify-center font-bold text-foreground overflow-hidden shadow-[inset_0_0_0_1px_var(--border-soft)]">
                {video.snippet.channelTitle.charAt(0)}
              </div>
              <div className="flex flex-col">
                <span className="font-semibold">{video.snippet.channelTitle}</span>
                <span className="text-xs text-muted">
                  {formatViewCount(video.statistics.viewCount)} views
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button 
                type="button"
                onClick={() => toggleFavorite(snippet)}
                aria-pressed={isFav}
                aria-label={isFav ? 'Remove from favorites' : 'Save to favorites'}
                className={`flex items-center gap-2 px-4 py-2 rounded-full font-semibold transition-transform hover:scale-[1.02] active:scale-[0.98] motion-reduce:transform-none ${
                  isFav 
                    ? 'bg-primary-soft text-primary hover:bg-primary-soft' 
                    : 'bg-surface-elevated hover:bg-surface-hover text-foreground'
                }`}
              >
                <Heart className={`w-5 h-5 ${isFav ? 'fill-primary' : ''}`} />
                {isFav ? 'Saved' : 'Save'}
              </button>
              <button 
                onClick={handleShare}
                className="flex items-center gap-2 px-4 py-2 rounded-full bg-surface-elevated hover:bg-surface-hover transition-transform font-semibold active:scale-[0.98] motion-reduce:transform-none"
                type="button"
                aria-label="Share video"
               >
                <Share2 className="w-5 h-5" />
                Share
              </button>
            </div>
          </div>

          {shareStatus ? (
            <p className="text-sm text-muted" aria-live="polite">
              {shareStatus}
            </p>
          ) : null}

          <div className="max-w-full overflow-hidden rounded-card border border-border-soft bg-background/45 p-4 text-sm leading-6 text-muted-foreground whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
            {video.snippet.description || "No description provided."}
          </div>
        </div>
      </div>
    </div>
  );
}
