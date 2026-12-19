import { describe, expect, it } from 'vitest';
import {
  DEFAULT_OG_IMAGE,
  HOME_DESCRIPTION,
  HOME_TITLE,
  aboutJsonLd,
  createMetadata,
  homeJsonLd,
  playlistDescription,
  playlistJsonLd,
  summarizeDescription,
  videoDescription,
  videoJsonLd,
} from './seo';
import type { PlaylistDetails, VideoDetails } from './youtube/types';

const VIDEO_ID = 'dQw4w9WgXcQ';
const PLAYLIST_ID = 'PLKpZ8AKgO7rYsTgLT5iId9bA0-SX6cMb-';

function video(overrides: Partial<VideoDetails> = {}): VideoDetails {
  return {
    id: VIDEO_ID,
    title: 'Midnight Drive Mix',
    channelTitle: 'Revive Music',
    thumbnailUrl: `https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg`,
    description:
      'A continuous mix for late drives. Stream: https://example.com/mix and follow the channel.',
    durationSeconds: 3723,
    viewCount: 69_600_000,
    publishedAt: '2026-01-02T03:04:05Z',
    ...overrides,
  };
}

function playlist(): PlaylistDetails {
  return {
    id: PLAYLIST_ID,
    title: 'Kolekcija',
    channelTitle: 'LXST CXNTURY',
    thumbnailUrl: `https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg`,
    videoCount: 2,
    items: [
      {
        videoId: VIDEO_ID,
        title: 'First track',
        channelTitle: 'LXST CXNTURY',
        thumbnailUrl: `https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg`,
        durationSeconds: 120,
        position: 1,
      },
    ],
  };
}

describe('createMetadata', () => {
  it('builds branded title, canonical, robots, and social defaults', () => {
    const metadata = createMetadata({
      title: 'About',
      description: 'About description',
      path: '/about',
    });

    expect(metadata.title).toEqual({ absolute: 'About | LiteTube' });
    expect(metadata.description).toBe('About description');
    expect(metadata.alternates).toEqual({
      canonical: 'https://ltube.vercel.app/about',
    });
    expect(metadata.robots).toEqual({ index: true, follow: true });
    expect(metadata.openGraph).toMatchObject({
      type: 'website',
      title: 'About | LiteTube',
      description: 'About description',
      url: 'https://ltube.vercel.app/about',
      siteName: 'LiteTube',
      images: [
        {
          ...DEFAULT_OG_IMAGE,
          url: 'https://ltube.vercel.app/og-default.png',
        },
      ],
    });
    expect(metadata.twitter).toMatchObject({
      card: 'summary_large_image',
      title: 'About | LiteTube',
      images: ['https://ltube.vercel.app/og-default.png'],
    });
  });

  it('supports a full home title, video type, custom images, and noindex', () => {
    const metadata = createMetadata({
      fullTitle: HOME_TITLE,
      description: HOME_DESCRIPTION,
      path: '/watch?v=test',
      type: 'video.other',
      images: [{ url: 'https://i.ytimg.com/vi/test/hqdefault.jpg', alt: 'Test' }],
      index: false,
      follow: false,
    });

    expect(metadata.title).toEqual({ absolute: HOME_TITLE });
    expect(metadata.openGraph).toMatchObject({
      type: 'video.other',
      url: 'https://ltube.vercel.app/watch?v=test',
      images: [{ url: 'https://i.ytimg.com/vi/test/hqdefault.jpg', alt: 'Test' }],
    });
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });
});

describe('description helpers', () => {
  it('strips labeled URLs, drops label-only lines, and clamps long descriptions', () => {
    const summary = summarizeDescription(
      'A mix for late drives.\nStream: https://example.com/mix\nInstagram: https://example.com/lxst\nFollow the channel.',
      40
    );

    expect(summary).toBe('A mix for late drives. Follow the...');
    expect(summarizeDescription('   ')).toBe('');
    expect(
      summarizeDescription('A mix for late drives. Stream: https://example.com/mix and follow the channel.')
    ).toBe('A mix for late drives. follow the channel.');
  });

  it('falls back when video metadata has no useful description', () => {
    expect(videoDescription(video({ description: '' }))).toBe(
      'Watch Midnight Drive Mix by Revive Music on LiteTube.'
    );
  });

  it('builds playlist descriptions without repeating the channel', () => {
    expect(
      playlistDescription({ title: 'LXST CXNTURY', channelTitle: 'LXST CXNTURY' })
    ).toBe('Play the LXST CXNTURY playlist on LiteTube.');
    expect(playlistDescription({ title: 'Kolekcija', channelTitle: 'LXST CXNTURY' })).toBe(
      'Play Kolekcija by LXST CXNTURY on LiteTube.'
    );
  });
});

describe('structured data', () => {
  it('describes the site and app on the home page', () => {
    const data = homeJsonLd();
    const types = data['@graph'].map((node) => node['@type']);

    expect(types).toEqual(['WebSite', 'WebApplication']);
    expect(data['@graph'][1]).toMatchObject({
      name: 'LiteTube',
      applicationCategory: 'EntertainmentApplication',
      operatingSystem: 'Web',
    });
  });

  it('describes the founder on the about page', () => {
    expect(aboutJsonLd()).toMatchObject({
      '@type': 'AboutPage',
      mainEntity: {
        '@type': 'Person',
        name: 'Aļģis Bernatovičs',
        sameAs: [
          'https://github.com/algisbernatovics',
          'https://www.linkedin.com/in/algisbernatovics',
        ],
      },
    });
  });

  it('emits VideoObject only when upload date metadata exists', () => {
    expect(videoJsonLd(video({ publishedAt: null }))).toBeNull();
    expect(videoJsonLd(video())).toMatchObject({
      '@type': 'VideoObject',
      name: 'Midnight Drive Mix',
      uploadDate: '2026-01-02T03:04:05Z',
      duration: 'PT1H2M3S',
      embedUrl: `https://www.youtube-nocookie.com/embed/${VIDEO_ID}`,
      url: `https://ltube.vercel.app/watch?v=${VIDEO_ID}`,
    });
  });

  it('describes a playlist and its ordered items', () => {
    expect(playlistJsonLd(playlist())).toMatchObject({
      '@type': 'CollectionPage',
      name: 'Kolekcija',
      url: `https://ltube.vercel.app/playlist?list=${encodeURIComponent(PLAYLIST_ID)}`,
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: 1,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'First track',
            url: `https://ltube.vercel.app/watch?v=${VIDEO_ID}&list=${encodeURIComponent(PLAYLIST_ID)}`,
          },
        ],
      },
    });
  });
});
