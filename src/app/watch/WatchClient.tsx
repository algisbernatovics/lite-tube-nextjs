"use client";

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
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

interface RelatedVideo {
  id: string;
  title: string;
  channelTitle: string;
  publishedAt?: string;
  thumbnail: string;
}

function formatPublishedAge(publishedAt?: string) {
  if (!publishedAt) {
    return '';
  }

  const published = new Date(publishedAt).getTime();

  if (Number.isNaN(published)) {
    return '';
  }

  const diff = Date.now() - published;
  const day = 1000 * 60 * 60 * 24;
  const year = day * 365;

  if (diff >= year) {
    return `${Math.max(1, Math.floor(diff / year))} year${diff >= year * 2 ? 's' : ''} ago`;
  }

  return `${Math.max(1, Math.floor(diff / day / 30))} month${diff >= day * 60 ? 's' : ''} ago`;
}

export default function WatchClient({ videoId, query }: { videoId: string, query?: string }) {
  const [video, setVideo] = useState<WatchVideo | null>(null);
  const [loading, setLoading] = useState(true);
  const [shareStatus, setShareStatus] = useState('');
  const [relatedVideos, setRelatedVideos] = useState<RelatedVideo[]>([]);
  const [endedVideoId, setEndedVideoId] = useState<string | null>(null);
  const { toggleFavorite, isFavorite } = useFavorites();
  const router = useRouter();
  const autoplayTimeoutRef = useRef<number | null>(null);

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
          .map((item) => ({
            id: item.id.videoId,
            title: item.snippet.title,
            channelTitle: item.snippet.channelTitle,
            publishedAt: item.snippet.publishedAt,
            thumbnail:
              item.snippet.thumbnails.high?.url ||
              item.snippet.thumbnails.medium?.url ||
              item.snippet.thumbnails.default?.url ||
              `https://i.ytimg.com/vi/${item.id.videoId}/hqdefault.jpg`,
          }));

        setRelatedVideos(items);
      })
      .catch(() => {
        if (!cancelled) {
          setRelatedVideos([]);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [query]);

  useEffect(() => {
    if (autoplayTimeoutRef.current) {
      window.clearTimeout(autoplayTimeoutRef.current);
      autoplayTimeoutRef.current = null;
    }
  }, [videoId]);

  useEffect(() => {
    return () => {
      if (autoplayTimeoutRef.current) {
        window.clearTimeout(autoplayTimeoutRef.current);
      }
    };
  }, []);

  const nextVideoId = (() => {
    if (!query || relatedVideos.length === 0) {
      return null;
    }

    const index = relatedVideos.findIndex((item) => item.id === videoId);

    if (index >= 0) {
      return relatedVideos[index + 1]?.id ?? null;
    }

    return relatedVideos.find((item) => item.id !== videoId)?.id ?? null;
  })();

  useEffect(() => {
    if (!query || !nextVideoId) {
      return;
    }

    router.prefetch(`/watch?v=${nextVideoId}&q=${encodeURIComponent(query)}`);
  }, [nextVideoId, query, router]);

  const visibleRelatedVideos = relatedVideos.filter((item) => item.id !== videoId).slice(0, 4);
  const showEndOverlay = endedVideoId === videoId;

  const openVideo = (targetVideoId: string) => {
    if (autoplayTimeoutRef.current) {
      window.clearTimeout(autoplayTimeoutRef.current);
      autoplayTimeoutRef.current = null;
    }

    setEndedVideoId(null);

    if (!query) {
      router.push(`/watch?v=${targetVideoId}`);
      return;
    }

    router.push(`/watch?v=${targetVideoId}&q=${encodeURIComponent(query)}`);
  };

  const handleEnded = () => {
    setEndedVideoId(videoId);

    if (!query || !nextVideoId) {
      return;
    }

    if (autoplayTimeoutRef.current) {
      window.clearTimeout(autoplayTimeoutRef.current);
    }

    autoplayTimeoutRef.current = window.setTimeout(() => {
      router.replace(`/watch?v=${nextVideoId}&q=${encodeURIComponent(query)}`);
    }, 1200);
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
        <Player
          videoId={videoId}
          onEnded={handleEnded}
          overlay={
            showEndOverlay && visibleRelatedVideos.length > 0 ? (
              <div className="flex h-full flex-col justify-end bg-gradient-to-t from-black via-black/70 to-black/10 p-5 md:p-6">
                <div className="mb-4 flex items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.22em] text-white/60">
                      Up next on LiteTube
                    </p>
                    <h2 className="mt-2 text-xl font-semibold text-white md:text-2xl">
                      Choose another video
                    </h2>
                  </div>
                  {nextVideoId ? (
                    <button
                      type="button"
                      onClick={() => openVideo(nextVideoId)}
                      className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                    >
                      Play next
                    </button>
                  ) : null}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  {visibleRelatedVideos.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => openVideo(item.id)}
                      className="group overflow-hidden rounded-2xl border border-white/10 bg-black/55 text-left backdrop-blur-sm transition-colors hover:border-primary/50 hover:bg-black/72"
                    >
                      <div className="relative aspect-video w-full overflow-hidden">
                        <Image
                          src={item.thumbnail}
                          alt={item.title}
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 25vw"
                          className="object-cover transition-transform duration-300 group-hover:scale-105"
                          unoptimized
                        />
                      </div>
                      <div className="space-y-1 p-3">
                        <h3 className="line-clamp-2 text-sm font-semibold text-white">
                          {item.title}
                        </h3>
                        <p className="text-xs text-white/70">{item.channelTitle}</p>
                        {item.publishedAt ? (
                          <p className="text-xs text-white/45">
                            {formatPublishedAge(item.publishedAt)}
                          </p>
                        ) : null}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ) : null
          }
        />
        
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
