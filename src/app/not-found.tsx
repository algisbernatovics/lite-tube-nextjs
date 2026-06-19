import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
      <h1 className="text-2xl font-bold">Page not found</h1>
      <p className="max-w-md text-foreground/70">
        The page or video you requested is not available on LiteTube.
      </p>
      <Link
        href="/"
        className="rounded-full bg-primary px-6 py-2 font-medium text-white hover:bg-primary/90"
      >
        Back to home
      </Link>
    </div>
  );
}
