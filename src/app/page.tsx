import type { Metadata } from 'next';
import { FeedScreen } from '@/features/videos/FeedScreen';
import { SITE_DESCRIPTION } from '@/lib/site';
import { normalizeSearchQuery } from '@/lib/youtube/input';

type Props = {
  searchParams: Promise<{ q?: string | string[] }>;
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const params = await searchParams;
  const rawQuery = Array.isArray(params.q) ? params.q[0] : params.q;
  const query = normalizeSearchQuery(rawQuery);

  if (!query) {
    return {
      title: 'Trending Music',
      description: SITE_DESCRIPTION,
      alternates: { canonical: '/' },
    };
  }

  return {
    title: `Search: ${query}`,
    description: `Search results for ${query} on LiteTube.`,
    alternates: { canonical: `/?q=${encodeURIComponent(query)}` },
  };
}

export default async function HomePage({ searchParams }: Props) {
  const params = await searchParams;
  const rawQuery = Array.isArray(params.q) ? params.q[0] : params.q;

  return (
    <FeedScreen
      rawQuery={rawQuery}
      basePath="/"
      baseQuery="trending music"
      baseHeading="Trending Music"
    />
  );
}
