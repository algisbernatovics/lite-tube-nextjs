import VideoGrid from '@/components/VideoGrid';

type Props = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function Home(props: Props) {
  const searchParams = await props.searchParams;
  const q = searchParams?.q as string;
  const query = q || 'Trending Music';

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">
        {q ? `Search results for "${q}"` : 'Trending Now'}
      </h1>
      <VideoGrid query={query} />
    </div>
  );
}
