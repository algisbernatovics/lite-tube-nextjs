export type WatchPlaylist = 'favorites';
export type PlaybackMode = 'none' | 'repeat' | 'shuffle';

export function parsePlaybackMode(value: string | null | undefined): PlaybackMode {
  return value === 'repeat' || value === 'shuffle' ? value : 'none';
}

export function buildWatchHref({
  videoId,
  query,
  playlist,
  mode,
}: {
  videoId: string;
  query?: string;
  playlist?: string;
  mode?: PlaybackMode;
}) {
  const params = new URLSearchParams({ v: videoId });

  if (playlist) {
    params.set('list', playlist);
  } else if (query) {
    params.set('q', query);
  }

  if (mode && mode !== 'none') {
    params.set('mode', mode);
  }

  return `/watch?${params.toString()}`;
}
