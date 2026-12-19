import type { Metadata } from 'next';
import { FavoritesClient } from '@/features/favorites/FavoritesClient';

export const metadata: Metadata = {
  title: 'Favorites',
  description: 'Your locally saved LiteTube favorites.',
  alternates: {
    canonical: '/favorites',
  },
};

export default function FavoritesPage() {
  return <FavoritesClient />;
}
