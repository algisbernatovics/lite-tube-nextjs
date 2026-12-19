import type { Metadata } from 'next';
import Link from 'next/link';
import packageJson from '../../../package.json';
import { JsonLd } from '@/components/seo/JsonLd';
import { buttonStyles } from '@/components/ui/button';
import { aboutJsonLd, createMetadata } from '@/lib/seo';
import {
  CONTACT_EMAIL,
  GITHUB_URL,
  LICENSE_URL,
  LINKEDIN_URL,
  REPOSITORY_URL,
} from '@/lib/site';

export const metadata: Metadata = createMetadata({
  title: 'About',
  description:
    'How LiteTube handles playback, YouTube data, local favorites, and themes.',
  path: '/about',
});

const PRINCIPLES = [
  {
    title: 'Playback',
    body: "Videos and playlists play in YouTube's embedded player. Chapters appear when the description includes timestamps, and you can use previous and next controls or switch between None, Repeat, and Shuffle. If a video can't be embedded, for example because it is age-restricted or removed, LiteTube skips it and moves on to the next playable item.",
  },
  {
    title: 'YouTube data',
    body: 'Search results, playlists, and video details come from YouTube. With a YouTube Data API key, LiteTube uses the Data API and can load up to 200 items from a playlist. Without an API key, it reads public YouTube pages and embed metadata, so some view counts, descriptions, or durations may be missing.',
  },
  {
    title: 'Favorites and theme',
    body: 'Favorites and your dark or light theme are stored in this browser, not in an account or database. Saved favorites can be played as their own queue with the same None, Repeat, and Shuffle modes.',
  },
];

export default function AboutPage() {
  return (
    <>
      <JsonLd data={aboutJsonLd()} />
      <div className="mx-auto flex max-w-3xl flex-col gap-8">
      <section className="flex flex-col gap-2">
        <h1 className="font-headline text-headline-lg text-on-surface text-balance">
          About LiteTube
        </h1>
        <p className="max-w-prose font-body text-body-md text-on-surface-variant text-pretty">
          LiteTube is a small YouTube client I built for music mixes, live sessions, and study
          playlists. Search videos and playlists, save what you like, and let a queue run
          without comments or a recommendation feed getting in the way.
        </p>
      </section>

      <section
        aria-label="About the founder"
        className="flex flex-col gap-4 rounded-lg border border-outline-variant bg-surface-low p-6"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-headline text-headline-md text-on-surface">
            Built by Aļģis Bernatovičs
          </h2>
          <span className="font-body text-body-sm text-on-surface-variant">Dobele, Latvia</span>
        </div>

        <div className="flex flex-col gap-2">
          <p className="max-w-prose font-body text-body-md text-on-surface-variant text-pretty">
            I&apos;m Aļģis Bernatovičs, a full-stack web developer based in Dobele, Latvia. I work
            with PHP/Laravel, Go, and Next.js.
          </p>
          <p className="max-w-prose font-body text-body-md text-on-surface-variant text-pretty">
            I built LiteTube because I use YouTube mostly for music, and it had become cluttered
            with ads and everything around the video. I wanted a simpler place to search, save
            favorites, and let playlists run.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-1">
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-sm font-label text-label-md text-on-surface-variant transition-colors duration-[120ms] ease-out hover:text-primary hover:underline"
          >
            GitHub
          </a>
          <a
            href={LINKEDIN_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-sm font-label text-label-md text-on-surface-variant transition-colors duration-[120ms] ease-out hover:text-primary hover:underline"
          >
            LinkedIn
          </a>
        </div>
      </section>

      <section
        aria-label="How LiteTube works"
        className="flex flex-col divide-y divide-outline-variant rounded-lg border border-outline-variant bg-surface-low"
      >
        {PRINCIPLES.map((principle) => (
          <div key={principle.title} className="flex flex-col gap-1 p-6">
            <h2 className="font-title text-title-md text-on-surface">{principle.title}</h2>
            <p className="max-w-prose font-body text-body-md text-on-surface-variant text-pretty">
              {principle.body}
            </p>
          </div>
        ))}
      </section>

      <section aria-label="Project details" className="flex flex-col gap-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="flex flex-col gap-1 rounded-md border border-outline-variant bg-surface-low p-4">
            <span className="font-label text-label-md text-on-surface-variant">Version</span>
            <span className="font-mono text-mono-sm text-on-surface tabular-nums">
              {packageJson.version}
            </span>
          </div>
          <div className="flex flex-col gap-1 rounded-md border border-outline-variant bg-surface-low p-4">
            <span className="font-label text-label-md text-on-surface-variant">Source</span>
            <a
              href={REPOSITORY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="truncate font-body text-body-sm text-on-surface underline decoration-outline-variant underline-offset-4 transition-colors duration-[120ms] ease-out hover:text-primary"
            >
              GitHub repository
            </a>
          </div>
          <div className="flex flex-col gap-1 rounded-md border border-outline-variant bg-surface-low p-4">
            <span className="font-label text-label-md text-on-surface-variant">Contact</span>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="break-all font-body text-body-sm text-on-surface underline decoration-outline-variant underline-offset-4 transition-colors duration-[120ms] ease-out hover:text-primary"
            >
              {CONTACT_EMAIL}
            </a>
          </div>
        </div>

        <p className="max-w-prose font-body text-body-sm text-on-surface-variant text-pretty">
          Video content, playback, thumbnails, and metadata come from YouTube. LiteTube is an
          independent project and is not affiliated with, endorsed by, or connected to YouTube
          or Google. The{' '}
          <a
            href={REPOSITORY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-sm underline decoration-outline-variant underline-offset-4 transition-colors duration-[120ms] ease-out hover:text-primary"
          >
            source code
          </a>{' '}
          is on GitHub under the{' '}
          <a
            href={LICENSE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-sm underline decoration-outline-variant underline-offset-4 transition-colors duration-[120ms] ease-out hover:text-primary"
          >
            MIT license
          </a>
          .
        </p>

        <div className="flex items-center gap-4">
          <Link href="/trending" className={buttonStyles({ variant: 'primary' })}>
            Explore trending
          </Link>
        </div>
      </section>
      </div>
    </>
  );
}
