import { isYouTubeVideoId } from '@/lib/youtube-input';
import VideoCard from '@/components/VideoCard';

interface SearchApiItem {
  id?: { videoId?: string };
  snippet: {
    title: string;
    channelTitle: string;
    thumbnails: {
      high?: { url: string };
      medium?: { url: string };
    };
  };
}

export default function VideoGrid({
  query,
  videos,
  error,
}: {
  query: string;
  videos: SearchApiItem[];
  error?: string;
}) {
  if (error) {
    return (
      <div className="rounded-panel border border-primary/30 bg-primary-soft p-5 text-left shadow-panel">
        <p className="text-sm font-semibold text-primary">Search failed</p>
        <p className="mt-2 text-sm text-muted-foreground">{error}</p>
      </div>
    );
  }

  const safeVideos = videos.filter((item) => isYouTubeVideoId(item.id?.videoId));

  if (safeVideos.length === 0) {
    return (
      <div className="rounded-panel border border-border-soft bg-surface/70 px-6 py-12 text-center text-muted shadow-panel">
        No results found for &quot;{query}&quot;.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {safeVideos.map(video => {
        const videoId = video.id?.videoId as string;
        const thumbnail =
          video.snippet.thumbnails.high?.url ||
          video.snippet.thumbnails.medium?.url ||
          `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
        const params = new URLSearchParams({ v: videoId, q: query, autoplay: '1' });

        return (
          <VideoCard
            key={videoId}
            href={`/watch?${params.toString()}`}
            title={video.snippet.title}
            channelTitle={video.snippet.channelTitle}
            thumbnail={thumbnail}
          />
        );
      })}
    </div>
  );
}
