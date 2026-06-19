import type { Metadata } from 'next';
import FavoritesContent from './FavoritesContent';

export const metadata: Metadata = {
  title: 'Your Local Favorites',
  description: 'Browse videos saved to your local LiteTube favorites list.',
  alternates: {
    canonical: '/favorites',
  },
};

export default function FavoritesPage() {
  return <FavoritesContent />;
}
