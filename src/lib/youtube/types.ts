export interface SearchVideo {
  id: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string;
  durationSeconds: number | null;
}

export interface PlaylistSummary {
  id: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string | null;
  videoCount: number | null;
}

export interface SearchCatalog {
  videos: SearchVideo[];
  playlists: PlaylistSummary[];
}

export interface PlaylistItem {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string;
  durationSeconds: number | null;
  position: number;
}

export interface PlaylistDetails extends PlaylistSummary {
  items: PlaylistItem[];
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
