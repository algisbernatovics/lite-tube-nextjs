import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import VideoGrid from '@/components/VideoGrid';
import { getSingleParam } from '@/lib/params';
import { SITE_DESCRIPTION } from '@/lib/site';
import { searchVideos } from '@/lib/youtube';
import type { SearchGridItem } from '@/lib/types';
import { normalizeSearchQuery } from '@/lib/validation';

type Props = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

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
  const rawQ = getSingleParam(searchParams?.q);
  const q = normalizeSearchQuery(rawQ);

  if (rawQ !== undefined && rawQ !== q) {
    redirect(q ? `/?q=${encodeURIComponent(q)}` : '/');
  }

  const query = q || 'Trending Music';

  let initialVideos: SearchGridItem[] = [];
  let initialError: string | null = null;

  try {
    const response = await searchVideos(query);
    initialVideos = (response.data.items ?? []).filter(
      (item): item is SearchGridItem => typeof item.id?.videoId === 'string'
    );
  } catch {
    initialError = 'Failed to load videos. Please try again.';
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">
        {q ? `Search results for "${q}"` : 'Trending Now'}
      </h1>
      <VideoGrid
        key={query}
        query={query}
        initialVideos={initialVideos}
        initialError={initialError}
      />
    </div>
  );
}
