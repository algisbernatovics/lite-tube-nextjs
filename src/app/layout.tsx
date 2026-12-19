import type { Metadata } from 'next';
import { Alata, Instrument_Sans, Spline_Sans_Mono } from 'next/font/google';
import type { ReactNode } from 'react';
import { GoogleAnalytics } from '@/components/analytics/GoogleAnalytics';
import { AppShell } from '@/components/layout/AppShell';
import { THEME_BOOTSTRAP_SCRIPT } from '@/features/theme/theme-script';
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/site';
import './globals.css';

const alata = Alata({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-alata',
  display: 'swap',
});

const instrumentSans = Instrument_Sans({
  subsets: ['latin'],
  variable: '--font-instrument',
  display: 'swap',
});

const splineSansMono = Spline_Sans_Mono({
  weight: '500',
  subsets: ['latin'],
  variable: '--font-spline-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_NAME,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    url: SITE_URL,
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html
      lang="en"
      className={`dark ${alata.variable} ${instrumentSans.variable} ${splineSansMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP_SCRIPT }} />
      </head>
      <body className="bg-surface font-body text-on-surface">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:font-label focus:text-label-lg focus:text-on-primary"
        >
          Skip to main content
        </a>
        <AppShell>{children}</AppShell>
        <GoogleAnalytics />
      </body>
    </html>
  );
}
