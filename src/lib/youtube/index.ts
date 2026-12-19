import 'server-only';
import { createYouTubeService, YouTubeError } from './service';

const service = createYouTubeService({
  apiKey: process.env.YOUTUBE_API_KEY,
  apiBaseUrl: process.env.YOUTUBE_API_BASE_URL,
  webOrigin: process.env.YOUTUBE_WEB_ORIGIN,
});

export const searchVideos = service.searchVideos;
export const searchCatalog = service.searchCatalog;
export const getVideo = service.getVideo;
export const getPlaylist = service.getPlaylist;
export { YouTubeError };
export type {
  PlaylistDetails,
  PlaylistItem,
  PlaylistSummary,
  SearchCatalog,
  SearchVideo,
  VideoDetails,
} from './types';
