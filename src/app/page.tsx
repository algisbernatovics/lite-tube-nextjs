import { FeedScreen } from '@/features/videos/FeedScreen';

type Props = {
  searchParams: Promise<{ q?: string | string[] }>;
};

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
