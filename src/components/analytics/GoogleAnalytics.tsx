'use client';

import Link from 'next/link';
import Script from 'next/script';
import { useSyncExternalStore } from 'react';
import { buttonStyles } from '@/components/ui/button';

const STORAGE_KEY = 'analytics-consent';

type ConsentChoice = 'granted' | 'denied';

let fallbackChoice: ConsentChoice | null = null;
const listeners = new Set<() => void>();

function normalizeChoice(value: string | null): ConsentChoice | null {
  return value === 'granted' || value === 'denied' ? value : null;
}

function readChoice(): ConsentChoice | null {
  try {
    const value = normalizeChoice(window.localStorage.getItem(STORAGE_KEY));
    fallbackChoice = value;
    return value;
  } catch {
    return fallbackChoice;
  }
}

function notify() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  function handleStorage(event: StorageEvent) {
    if (event.key === STORAGE_KEY) listener();
  }

  window.addEventListener('storage', handleStorage);

  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', handleStorage);
  };
}

function storeChoice(choice: ConsentChoice) {
  fallbackChoice = choice;
  try {
    window.localStorage.setItem(STORAGE_KEY, choice);
  } catch {
    // The choice still applies for the current page when storage is unavailable.
  }
  notify();
}

export function GoogleAnalytics({ measurementId }: { measurementId?: string }) {
  const choice = useSyncExternalStore(subscribe, readChoice, () => undefined);

  if (!measurementId || choice === undefined) {
    return null;
  }

  function choose(nextChoice: ConsentChoice) {
    storeChoice(nextChoice);
  }

  const measurementIdJson = JSON.stringify(measurementId);

  return (
    <>
      {choice === 'granted' ? (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`}
            strategy="afterInteractive"
          />
          <Script id="google-analytics" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', ${measurementIdJson});
            `}
          </Script>
        </>
      ) : null}

      {choice === null ? (
        <aside
          aria-label="Analytics cookies"
          className="fixed bottom-4 left-4 right-4 z-50 mx-auto flex max-w-3xl flex-col gap-3 rounded-lg border border-outline-variant bg-surface-container p-4 text-on-surface shadow-lg md:flex-row md:items-center md:justify-between"
        >
          <div className="flex flex-col gap-1">
            <p className="font-title text-title-md text-on-surface">Analytics cookies</p>
            <p className="font-body text-body-sm text-on-surface-variant">
              LiteTube uses Google Analytics 4 to understand page usage. It loads only if you
              accept.{' '}
              <Link href="/privacy" className="underline underline-offset-4 hover:text-primary">
                Privacy policy
              </Link>
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <button
              type="button"
              className={buttonStyles({ variant: 'primary', size: 'sm' })}
              onClick={() => choose('granted')}
            >
              Accept analytics
            </button>
            <button
              type="button"
              className={buttonStyles({ variant: 'secondary', size: 'sm' })}
              onClick={() => choose('denied')}
            >
              Reject analytics
            </button>
          </div>
        </aside>
      ) : null}
    </>
  );
}
