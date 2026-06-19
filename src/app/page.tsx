import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import VideoGrid from '@/components/VideoGrid';
import { getSingleParam } from '@/lib/params';
import { checkRateLimit, getClientKey } from '@/lib/rate-limit';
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
  const hasInvalidQuery = rawQ !== undefined && !q;

  if (rawQ !== undefined && q && rawQ !== q) {
    redirect(`/?q=${encodeURIComponent(q)}`);
  }

  const query = q || 'Trending Music';

  let initialVideos: SearchGridItem[] = [];
  let initialError: string | null = null;

  if (hasInvalidQuery) {
    initialError = 'Missing or invalid query parameter.';
  } else {
    const rateLimit = checkRateLimit(`search:${getClientKey(await headers())}`);

    if (!rateLimit.allowed) {
      initialError = 'Too many requests. Please try again later.';
    } else {
      try {
        const response = await searchVideos(query);
        initialVideos = (response.data.items ?? []).filter(
          (item): item is SearchGridItem => typeof item.id?.videoId === 'string'
        );
      } catch {
        initialError = 'Failed to load videos. Please try again.';
      }
    }
  }

  let heading = 'Trending Now';

  if (hasInvalidQuery) {
    heading = 'Invalid search query';
  }

  if (q) {
    heading = `Search results for "${q}"`;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">{heading}</h1>
      <VideoGrid
        key={query}
        query={query}
        initialVideos={initialVideos}
        initialError={initialError}
      />
    </div>
  );
}
