export interface VideoSnippet {
  id: string;
  title: string;
  thumbnail: string;
  channelTitle: string;
}

export interface SearchGridItem {
  id: { videoId: string };
  snippet: {
    title: string;
    channelTitle: string;
    thumbnails: {
      high?: { url: string };
      medium?: { url: string };
    };
  };
}

export interface WatchVideoData {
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
