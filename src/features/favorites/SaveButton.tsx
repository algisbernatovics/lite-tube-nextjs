'use client';

import { Heart } from 'lucide-react';
import { buttonStyles } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useFavorites } from './store';
import type { FavoriteVideo } from './types';

export function SaveButton({
  video,
  className,
}: {
  video: FavoriteVideo;
  className?: string;
}) {
  const { favorites, toggleFavorite } = useFavorites();
  const saved = favorites.some((item) => item.id === video.id);

  return (
    <button
      type="button"
      aria-pressed={saved}
      onClick={() => toggleFavorite(video)}
      className={cn(
        buttonStyles({ variant: saved ? 'soft' : 'secondary', size: 'sm' }),
        className
      )}
    >
      <Heart
        aria-hidden="true"
        className={cn('size-[18px] transition-colors duration-[120ms] ease-out', saved && 'fill-current')}
      />
      <span>{saved ? 'Saved' : 'Save'}</span>
    </button>
  );
}
