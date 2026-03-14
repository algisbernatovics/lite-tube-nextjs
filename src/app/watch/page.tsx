import { Suspense } from 'react';
import WatchClient from './WatchClient';

type Props = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function WatchPage(props: Props) {
  const searchParams = await props.searchParams;
  const v = searchParams?.v as string;
  const q = searchParams?.q as string;

  if (!v) {
    return <div className="p-10 text-center text-foreground/50">No video specified.</div>;
  }

  return (
    <Suspense fallback={
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="animate-pulse w-full aspect-video bg-surface rounded-2xl"></div>
        <div className="animate-pulse h-8 bg-surface rounded w-3/4"></div>
      </div>
    }>
      <WatchClient videoId={v} query={q} />
    </Suspense>
  );
}
