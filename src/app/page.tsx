import type { Metadata } from 'next';
import { JsonLd } from '@/components/seo/JsonLd';
import { FeedScreen } from '@/features/videos/FeedScreen';
import {
  HOME_DESCRIPTION,
  HOME_TITLE,
  createMetadata,
  homeJsonLd,
} from '@/lib/seo';
import { getSingleParam, normalizeSearchQuery } from '@/lib/youtube/input';

type Props = {
  searchParams: Promise<{ q?: string | string[] }>;
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const params = await searchParams;
  const rawQuery = getSingleParam(params.q);
  const query = normalizeSearchQuery(rawQuery);
  const hasRawQuery = typeof rawQuery === 'string' && rawQuery.trim().length > 0;

  if (!query) {
    if (hasRawQuery) {
      return createMetadata({
        title: 'Search error',
        description: 'The search query is invalid. Return to the LiteTube home page to browse music mixes and playlists.',
        path: '/',
        index: false,
        follow: true,
      });
    }

    return createMetadata({
      fullTitle: HOME_TITLE,
      description: HOME_DESCRIPTION,
      path: '/',
    });
  }

  return createMetadata({
    title: `Search: ${query}`,
    description: `Search YouTube videos and playlists for "${query}" on LiteTube.`,
    path: `/?q=${encodeURIComponent(query)}`,
    index: false,
    follow: true,
  });
}

export default async function HomePage({ searchParams }: Props) {
  const params = await searchParams;
  const rawQuery = getSingleParam(params.q);

  return (
    <>
      <JsonLd data={homeJsonLd()} />
      <FeedScreen
        rawQuery={rawQuery}
        basePath="/"
        baseQuery="trending music"
        baseHeading="Trending Music"
      />
    </>
  );
}
