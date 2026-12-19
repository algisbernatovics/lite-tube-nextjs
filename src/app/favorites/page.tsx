import type { Metadata } from 'next';
import { FavoritesClient } from '@/features/favorites/FavoritesClient';
import { createMetadata } from '@/lib/seo';

export const metadata: Metadata = createMetadata({
  title: 'Favorites',
  description: 'Your locally saved LiteTube favorites.',
  path: '/favorites',
  index: false,
  follow: true,
});

export default function FavoritesPage() {
  return <FavoritesClient />;
}
