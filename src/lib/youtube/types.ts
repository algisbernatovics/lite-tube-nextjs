export interface SearchVideo {
  id: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string;
  durationSeconds: number | null;
}

export interface VideoDetails {
  id: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string;
  description: string;
  durationSeconds: number | null;
  viewCount: number | null;
  publishedAt: string | null;
}

export function youtubeThumbnailUrl(videoId: string) {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}
