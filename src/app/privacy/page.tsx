import type { Metadata } from 'next';
import { createMetadata } from '@/lib/seo';
import { CONTACT_EMAIL } from '@/lib/site';

export const metadata: Metadata = createMetadata({
  title: 'Privacy',
  description: 'How LiteTube handles local storage, YouTube playback and optional analytics.',
  path: '/privacy',
});

export default function PrivacyPage() {
  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="font-headline text-headline-lg text-on-surface">Privacy Policy</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          LiteTube is a personal project by Aļģis Bernatovičs (Dobele, Latvia). Contact:{' '}
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="text-on-surface underline decoration-outline-variant underline-offset-4 hover:text-primary"
          >
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      </header>

      <section className="flex flex-col gap-2">
        <h2 className="font-title text-title-lg text-on-surface">What stays on your device</h2>
        <p className="max-w-prose font-body text-body-md text-on-surface-variant">
          LiteTube stores your favorites in browser localStorage (key{' '}
          <code>litetube:favorites:v1</code>, migrating the older <code>litetube_favorites</code>{' '}
          key) and your dark or light theme preference. This data stays in your browser and is
          not sent to me.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="font-title text-title-lg text-on-surface">YouTube</h2>
        <p className="max-w-prose font-body text-body-md text-on-surface-variant">
          Videos are played through the YouTube embedded player. Loading the player or starting a
          video sends a request to YouTube and Google, which may set their own cookies or process
          technical data under their policies. Search, trending, playlist and metadata requests
          are made from LiteTube&apos;s server to YouTube.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="font-title text-title-lg text-on-surface">Analytics</h2>
        <p className="max-w-prose font-body text-body-md text-on-surface-variant">
          If you click &quot;Accept analytics&quot;, LiteTube loads Google Analytics 4 to measure
          page views and basic usage. Google Analytics sets cookies or identifiers such as{' '}
          <code>_ga</code> and sends usage data to Google. The legal basis is your consent. No
          analytics script or cookie is loaded before you accept. If you click &quot;Reject
          analytics&quot;, the choice is stored and no analytics runs. I do not use this data for
          advertising or sell it.
        </p>
        <p className="max-w-prose font-body text-body-md text-on-surface-variant">
          The site is hosted on Vercel, which processes standard request logs such as IP address,
          user agent and requested URL as a hosting provider.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="font-title text-title-lg text-on-surface">Your choices</h2>
        <p className="max-w-prose font-body text-body-md text-on-surface-variant">
          Use &quot;Cookie settings&quot; in the footer to change or withdraw your consent at any
          time. You may also request access, correction, deletion, restriction, portability or
          object to processing, and may complain to the Latvian data protection authority (DVI).
          Contact:{' '}
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="text-on-surface underline decoration-outline-variant underline-offset-4 hover:text-primary"
          >
            {CONTACT_EMAIL}
          </a>
          .
        </p>
        <p className="font-body text-body-sm text-on-surface-variant">Last updated: 2026-12-20</p>
      </section>
    </article>
  );
}
