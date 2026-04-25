import axios from 'axios';

function getApiKey() {
  const apiKey = process.env.YOUTUBE_API_KEY;

  if (!apiKey) {
    throw new Error('Missing YOUTUBE_API_KEY');
  }

  return apiKey;
}

export async function searchVideos(query: string) {
  return axios.get('https://www.googleapis.com/youtube/v3/search', {
    params: {
      part: 'snippet',
      q: query,
      type: 'video',
      maxResults: 20,
      key: getApiKey(),
    },
  });
}

export async function getVideoDetails(id: string) {
  return axios.get('https://www.googleapis.com/youtube/v3/videos', {
    params: {
      part: 'snippet,contentDetails,statistics',
      id,
      key: getApiKey(),
    },
  });
}
