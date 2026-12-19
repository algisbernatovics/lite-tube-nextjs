import type { Metadata } from 'next';
import { FeedScreen } from '@/features/videos/FeedScreen';
import { createMetadata } from '@/lib/seo';

export const metadata: Metadata = createMetadata({
  title: 'Trending music mixes and playlists',
  description:
    'Browse trending music mixes, live sessions, and playlists on LiteTube. Search YouTube, save favorites in your browser, and play with Repeat or Shuffle.',
  path: '/trending',
});

type Props = {
  searchParams: Promise<{ q?: string | string[] }>;
};

export default async function TrendingPage({ searchParams }: Props) {
  const params = await searchParams;
  const rawQuery = Array.isArray(params.q) ? params.q[0] : params.q;

  return (
    <FeedScreen
      rawQuery={rawQuery}
      basePath="/trending"
      baseQuery="trending music videos"
      baseHeading="Trending Videos"
    />
  );
}
