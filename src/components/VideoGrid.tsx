import Link from 'next/link';
import Image from 'next/image';
import { isYouTubeVideoId } from '@/lib/youtube-input';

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
      <div className="rounded-2xl border border-primary/30 bg-surface p-5 text-left">
        <p className="text-sm font-semibold text-primary">Search failed</p>
        <p className="mt-2 text-sm text-foreground/70">{error}</p>
      </div>
    );
  }

  const safeVideos = videos.filter((item) => isYouTubeVideoId(item.id?.videoId));

  if (safeVideos.length === 0) {
    return <div className="text-foreground/50 py-10 text-center">No results found for &quot;{query}&quot;.</div>;
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {safeVideos.map(video => {
        const videoId = video.id?.videoId as string;
        const thumbnail =
          video.snippet.thumbnails.high?.url ||
          video.snippet.thumbnails.medium?.url ||
          `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
        const params = new URLSearchParams({ v: videoId, q: query });

        return (
          <Link href={`/watch?${params.toString()}`} key={videoId} className="group flex flex-col gap-3 cursor-pointer">
            <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-surface">
              <Image
                src={thumbnail}
                alt={video.snippet.title}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 25vw"
                className="object-cover group-hover:scale-105 transition-transform duration-300"
                unoptimized
              />
            </div>
            <div className="flex flex-col">
              <h3 className="font-medium text-foreground line-clamp-2 leading-snug group-hover:text-primary transition-colors">
                {video.snippet.title}
              </h3>
              <span className="text-sm text-foreground/60 mt-1">
                {video.snippet.channelTitle}
              </span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
