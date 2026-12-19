import type { Metadata } from 'next';
import { FeedScreen } from '@/features/videos/FeedScreen';

export const metadata: Metadata = {
  title: 'Trending',
  description: 'Browse trending music mixes and live sessions on LiteTube.',
  alternates: {
    canonical: '/trending',
  },
};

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
