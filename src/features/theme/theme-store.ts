'use client';

import { useSyncExternalStore } from 'react';
import { THEME_STORAGE_KEY } from './theme-script';

export type Theme = 'dark' | 'light';

const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

function applyThemeToDocument(theme: Theme) {
  const root = document.documentElement;

  root.classList.toggle('dark', theme === 'dark');
  root.classList.toggle('light', theme === 'light');
}

function readTheme(): Theme {
  return document.documentElement.classList.contains('light') ? 'light' : 'dark';
}

function writeTheme(theme: Theme) {
  applyThemeToDocument(theme);

  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // The theme still applies for the current page when storage is unavailable.
  }

  notify();
}

function handleStorage(event: StorageEvent) {
  if (event.key !== THEME_STORAGE_KEY) {
    return;
  }

  applyThemeToDocument(event.newValue === 'light' ? 'light' : 'dark');
  notify();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('storage', handleStorage);

  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', handleStorage);
  };
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, readTheme, () => 'dark');

  return {
    theme,
    toggleTheme: () => writeTheme(theme === 'dark' ? 'light' : 'dark'),
  };
}
