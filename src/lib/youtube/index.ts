import 'server-only';
import { createYouTubeService, YouTubeError } from './service';

const service = createYouTubeService({ apiKey: process.env.YOUTUBE_API_KEY });

export const searchVideos = service.searchVideos;
export const getVideo = service.getVideo;
export { YouTubeError };
export type { SearchVideo, VideoDetails } from './types';
