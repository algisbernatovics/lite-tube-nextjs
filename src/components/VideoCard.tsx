import Image from 'next/image';
import Link from 'next/link';

export default function VideoCard({
  href,
  title,
  channelTitle,
  thumbnail,
}: {
  href: string;
  title: string;
  channelTitle: string;
  thumbnail: string;
}) {
  return (
    <Link
      href={href}
      className="group flex min-w-0 flex-col gap-3 rounded-card p-2 -m-2 transition-colors hover:bg-surface/70 focus-visible:bg-surface/70"
    >
      <div className="relative aspect-video w-full overflow-hidden rounded-card border border-border-soft bg-surface-elevated shadow-panel">
        <Image
          src={thumbnail}
          alt={title}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 25vw"
          className="object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transform-none motion-reduce:transition-none"
          unoptimized
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background/45 via-transparent to-transparent opacity-0 transition-opacity group-hover:opacity-100 motion-reduce:transition-none" />
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        <h2 className="line-clamp-2 text-[0.95rem] font-semibold leading-snug text-foreground transition-colors group-hover:text-primary">
          {title}
        </h2>
        <span className="truncate text-sm text-muted">
          {channelTitle}
        </span>
      </div>
    </Link>
  );
}
