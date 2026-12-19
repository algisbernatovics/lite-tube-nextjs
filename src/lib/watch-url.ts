export type WatchPlaylist = 'favorites';

export function buildWatchHref({
  videoId,
  query,
  playlist,
}: {
  videoId: string;
  query?: string;
  playlist?: WatchPlaylist;
}) {
  const params = new URLSearchParams({ v: videoId });

  if (playlist) {
    params.set('list', playlist);
  } else if (query) {
    params.set('q', query);
  }

  return `/watch?${params.toString()}`;
}
