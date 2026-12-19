export const SITE_NAME = 'LiteTube';
export const SITE_DESCRIPTION =
  'A focused YouTube client for music mixes, live sessions, and study playlists.';
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, '') || 'https://ltube.vercel.app';
export const REPOSITORY_URL = 'https://github.com/algisbernatovics/lite-tube-nextjs';

export function getCanonicalUrl(path = '/') {
  return new URL(path, `${SITE_URL}/`).toString();
}
