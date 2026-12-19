import type { Metadata } from 'next';
import { GITHUB_URL, LINKEDIN_URL, SITE_NAME, getCanonicalUrl } from './site';
import type { PlaylistDetails, VideoDetails } from './youtube/types';

export const HOME_TITLE = 'LiteTube | YouTube client for music mixes and playlists';
export const HOME_DESCRIPTION =
  'LiteTube is a focused YouTube client for music mixes and playlists. Search videos and playlists, save favorites in your browser, and play with None, Repeat, or Shuffle.';

export const DEFAULT_OG_IMAGE = {
  url: '/og-default.png',
  width: 1200,
  height: 630,
  alt: 'LiteTube, a focused YouTube client for music mixes and playlists',
};

export interface SeoImage {
  url: string;
  width?: number;
  height?: number;
  alt?: string;
}

export interface SeoMetadataOptions {
  title?: string;
  fullTitle?: string;
  description: string;
  path: string;
  type?: 'website' | 'video.other';
  images?: SeoImage[];
  index?: boolean;
  follow?: boolean;
}

function absoluteUrl(value: string) {
  return /^https?:\/\//.test(value) ? value : getCanonicalUrl(value);
}

export function createMetadata({
  title,
  fullTitle,
  description,
  path,
  type = 'website',
  images = [],
  index = true,
  follow = true,
}: SeoMetadataOptions): Metadata {
  const resolvedTitle = fullTitle ?? `${title ?? SITE_NAME} | ${SITE_NAME}`;
  const url = getCanonicalUrl(path);
  const resolvedImages = (images.length > 0 ? images : [DEFAULT_OG_IMAGE]).map((image) => ({
    ...image,
    url: absoluteUrl(image.url),
  }));

  return {
    title: { absolute: resolvedTitle },
    description,
    alternates: {
      canonical: url,
    },
    robots: {
      index,
      follow,
    },
    openGraph: {
      type,
      locale: 'en_US',
      siteName: SITE_NAME,
      title: resolvedTitle,
      description,
      url,
      images: resolvedImages,
    },
    twitter: {
      card: 'summary_large_image',
      title: resolvedTitle,
      description,
      images: resolvedImages.map((image) => image.url),
    },
  };
}

const URL_WITH_LABEL =
  /\b(?:stream|watch|listen|download|video by|follow|source|link|website|instagram|telegram|vk|spotify|apple music|yandex music|soundcloud|facebook|twitter|tiktok)\s*:?\s*https?:\/\/\S+(?:\s+(?:and|or|&))?/gi;

export function summarizeDescription(value: string, maxLength = 160) {
  const cleaned = value
    .split(/\r?\n/)
    .map((line) =>
      line
        .replace(URL_WITH_LABEL, ' ')
        .replace(/https?:\/\/\S+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
    )
    .filter((line) => line && !/:\s*$/.test(line))
    .join(' ')
    .replace(/\s+([.,;:])/g, '$1')
    .trim();

  if (!cleaned) {
    return '';
  }

  if (cleaned.length <= maxLength) {
    return cleaned;
  }

  const cut = cleaned.slice(0, maxLength);
  const lastSpace = cut.lastIndexOf(' ');
  const shortened = cut.slice(0, lastSpace > maxLength * 0.6 ? lastSpace : maxLength).trim();

  return `${shortened}...`;
}

export function videoDescription(video: VideoDetails) {
  const summary = summarizeDescription(video.description);

  return summary.length >= 20
    ? summary
    : `Watch ${video.title} by ${video.channelTitle} on LiteTube.`;
}

export function playlistDescription(playlist: Pick<PlaylistDetails, 'title' | 'channelTitle'>) {
  return playlist.channelTitle === playlist.title
    ? `Play the ${playlist.title} playlist on LiteTube.`
    : `Play ${playlist.title} by ${playlist.channelTitle} on LiteTube.`;
}

function isoDuration(totalSeconds: number) {
  const rounded = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(rounded / 3600);
  const minutes = Math.floor((rounded % 3600) / 60);
  const seconds = rounded % 60;

  return `PT${hours > 0 ? `${hours}H` : ''}${minutes > 0 ? `${minutes}M` : ''}${seconds}S`;
}

const PERSON_SCHEMA = {
  '@type': 'Person',
  name: 'Aļģis Bernatovičs',
  jobTitle: 'Full-stack web developer',
  url: GITHUB_URL,
  sameAs: [GITHUB_URL, LINKEDIN_URL],
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Dobele',
    addressCountry: 'LV',
  },
};

export function homeJsonLd() {
  const websiteId = `${getCanonicalUrl('/')}#website`;
  const appId = `${getCanonicalUrl('/')}#webapp`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': websiteId,
        name: SITE_NAME,
        url: getCanonicalUrl('/'),
        description: HOME_DESCRIPTION,
        inLanguage: 'en',
      },
      {
        '@type': 'WebApplication',
        '@id': appId,
        name: SITE_NAME,
        url: getCanonicalUrl('/'),
        description: HOME_DESCRIPTION,
        applicationCategory: 'EntertainmentApplication',
        operatingSystem: 'Web',
        isPartOf: { '@id': websiteId },
        author: PERSON_SCHEMA,
      },
    ],
  };
}

export function aboutJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name: 'About LiteTube',
    url: getCanonicalUrl('/about'),
    mainEntity: PERSON_SCHEMA,
  };
}

export function videoJsonLd(video: VideoDetails) {
  if (!video.publishedAt) {
    return null;
  }

  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: video.title,
    description: videoDescription(video),
    thumbnailUrl: [video.thumbnailUrl],
    uploadDate: video.publishedAt,
    ...(video.durationSeconds != null
      ? { duration: isoDuration(video.durationSeconds) }
      : {}),
    embedUrl: `https://www.youtube-nocookie.com/embed/${video.id}`,
    url: getCanonicalUrl(`/watch?v=${video.id}`),
  };
}

export function playlistJsonLd(playlist: PlaylistDetails) {
  const url = getCanonicalUrl(`/playlist?list=${encodeURIComponent(playlist.id)}`);

  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: playlist.title,
    description: playlistDescription(playlist),
    url,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: playlist.items.length,
      itemListElement: playlist.items.map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: item.title,
        url: getCanonicalUrl(
          `/watch?v=${encodeURIComponent(item.videoId)}&list=${encodeURIComponent(playlist.id)}`
        ),
      })),
    },
  };
}
