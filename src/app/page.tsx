import type { Metadata } from 'next';
import VideoGrid from '@/components/VideoGrid';
import { SITE_DESCRIPTION } from '@/lib/site';
import { getSingleParam, normalizeSearchQuery } from '@/lib/youtube-input';
import { searchVideos } from '@/lib/youtube';

type Props = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const searchParams = await props.searchParams;
  const q = normalizeSearchQuery(getSingleParam(searchParams?.q));

  if (!q) {
    return {
      title: 'Trending Now',
      description: SITE_DESCRIPTION,
      alternates: {
        canonical: '/',
      },
    };
  }

  return {
    title: `Search: ${q}`,
    description: `Watch ad-free YouTube search results for ${q} on LiteTube.`,
    alternates: {
      canonical: `/?q=${encodeURIComponent(q)}`,
    },
  };
}

export default async function Home(props: Props) {
  const searchParams = await props.searchParams;
  const q = normalizeSearchQuery(getSingleParam(searchParams?.q));
  const query = q || 'Trending Music';
  let videos: Awaited<ReturnType<typeof searchVideos>>['data']['items'] = [];
  let error: string | undefined;

  try {
    const response = await searchVideos(query);
    videos = response.data.items;
  } catch (searchError) {
    console.error('Unable to load search results:', searchError);
    error = 'Search is temporarily unavailable. Please try again later.';
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">
        {q ? `Search results for "${q}"` : 'Trending Now'}
      </h1>
      <VideoGrid key={query} query={query} videos={videos} error={error} />
    </div>
  );
}
