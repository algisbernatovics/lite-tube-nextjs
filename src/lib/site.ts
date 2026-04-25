export const SITE_NAME = 'LiteTube';
export const SITE_DESCRIPTION = 'A lightweight, ad-free YouTube experience with cleaner sharing and fast search.';
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, '') || 'https://ltube.vercel.app';

export function getCanonicalUrl(path = '/') {
  return new URL(path, SITE_URL).toString();
}
