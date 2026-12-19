import type { Metadata } from 'next';
import Link from 'next/link';
import packageJson from '../../../package.json';
import { buttonStyles } from '@/components/ui/button';
import { GITHUB_URL, LINKEDIN_URL, REPOSITORY_URL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'About',
  description: 'How LiteTube approaches playback, local favorites, and theming.',
  alternates: {
    canonical: '/about',
  },
};

const PRINCIPLES = [
  {
    title: 'Focused playback',
    body: 'The watch page puts the video first, with direct sharing and chapters when the description includes timestamps.',
  },
  {
    title: 'Saved locally',
    body: 'Favorites and theme preference stay in this browser. No account is needed.',
  },
  {
    title: 'Day and night ready',
    body: 'Switch between dark and light themes from the header. Your choice is remembered between visits.',
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8">
      <section className="flex flex-col gap-2">
        <h1 className="font-headline text-headline-lg text-on-surface text-balance">
          About LiteTube
        </h1>
        <p className="max-w-prose font-body text-body-md text-on-surface-variant text-pretty">
          LiteTube is a lightweight YouTube client for music mixes, live sessions, and study
          playlists. Search, save, and watch without recommendations or comments crowding the
          page.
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
            I&apos;m Aļģis Bernatovičs, a full-stack web developer based in Dobele, Latvia. Most
            days I build with PHP/Laravel, Go, and Next.js, and at home I run local language
            models on a dual-GPU Linux desktop.
          </p>
          <p className="max-w-prose font-body text-body-md text-on-surface-variant text-pretty">
            I built LiteTube because YouTube has too many ads and too much clutter. I wanted a
            fast, focused place to search, save, and let music playlists run without
            distractions.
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
        aria-label="Core principles"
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
            <span className="font-label text-label-md text-on-surface-variant">Catalog</span>
            <span className="font-title text-title-md text-on-surface">Music &amp; live sets</span>
          </div>
          <div className="flex flex-col gap-1 rounded-md border border-outline-variant bg-surface-low p-4">
            <span className="font-label text-label-md text-on-surface-variant">Source</span>
            <a
              href={REPOSITORY_URL}
              target="_blank"
              rel="noreferrer"
              className="truncate font-body text-body-sm text-on-surface underline decoration-outline-variant underline-offset-4 transition-colors duration-[120ms] ease-out hover:text-primary"
            >
              GitHub repository
            </a>
          </div>
        </div>

        <p className="max-w-prose font-body text-body-sm text-on-surface-variant text-pretty">
          Video playback and metadata are provided by YouTube. LiteTube is an independent
          project and is not affiliated with, endorsed by, or connected to YouTube or Google.
        </p>

        <div className="flex items-center gap-4">
          <Link href="/trending" className={buttonStyles({ variant: 'primary' })}>
            Explore trending
          </Link>
        </div>
      </section>
    </div>
  );
}
