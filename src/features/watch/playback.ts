import type { PlaybackMode } from '@/lib/watch-url';

export type RandomSource = () => number;

export interface PlaybackRequest {
  queueIds: string[];
  currentId: string | null;
  mode: PlaybackMode;
  shuffleOrder: string[] | null;
}

function uniqueQueueIds(queueIds: string[]) {
  return [...new Set(queueIds.filter(Boolean))];
}

function shuffle<T>(items: T[], rng: RandomSource): T[] {
  const copy = [...items];

  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(rng() * (index + 1));
    const current = copy[index] as T;
    copy[index] = copy[swapIndex] as T;
    copy[swapIndex] = current;
  }

  return copy;
}

export function createShuffleOrder(
  queueIds: string[],
  currentId: string | null,
  rng: RandomSource = Math.random
): string[] {
  const queue = uniqueQueueIds(queueIds);

  if (currentId && queue.includes(currentId)) {
    return [currentId, ...shuffle(queue.filter((id) => id !== currentId), rng)];
  }

  return shuffle(queue, rng);
}

function reshuffleOrder(
  queueIds: string[],
  currentId: string | null,
  rng: RandomSource
): string[] {
  const queue = uniqueQueueIds(queueIds);
  const order = shuffle(queue, rng);

  if (order.length > 1 && order[0] === currentId) {
    const first = order[0] as string;
    order[0] = order[1] as string;
    order[1] = first;
  }

  return order;
}

function effectiveShuffleOrder(
  request: PlaybackRequest,
  rng: RandomSource
): string[] | null {
  const queue = uniqueQueueIds(request.queueIds);
  const storedOrder = request.shuffleOrder?.filter((id) => queue.includes(id)) ?? [];

  if (storedOrder.length === 0) {
    return createShuffleOrder(queue, request.currentId, rng);
  }

  if (request.currentId && queue.includes(request.currentId) && !storedOrder.includes(request.currentId)) {
    return createShuffleOrder(queue, request.currentId, rng);
  }

  return storedOrder;
}

export function getNextTrackId(
  request: PlaybackRequest,
  rng: RandomSource = Math.random
): { videoId: string | null; shuffleOrder: string[] | null } {
  const queue = uniqueQueueIds(request.queueIds);

  if (queue.length === 0) {
    return { videoId: null, shuffleOrder: request.shuffleOrder };
  }

  if (request.mode === 'shuffle') {
    const order = effectiveShuffleOrder(request, rng) ?? [];

    if (order.length === 0) {
      return { videoId: null, shuffleOrder: request.shuffleOrder };
    }

    const currentIndex = request.currentId ? order.indexOf(request.currentId) : -1;

    if (currentIndex >= 0 && currentIndex + 1 < order.length) {
      return { videoId: order[currentIndex + 1] as string, shuffleOrder: order };
    }

    if (currentIndex === -1 && order.length > 0) {
      const first = order.find((id) => id !== request.currentId) ?? order[0] ?? null;
      return { videoId: first, shuffleOrder: order };
    }

    const nextOrder = reshuffleOrder(queue, request.currentId, rng);
    return { videoId: nextOrder[0] ?? null, shuffleOrder: nextOrder };
  }

  const currentIndex = request.currentId ? queue.indexOf(request.currentId) : -1;

  if (currentIndex === -1) {
    return { videoId: queue[0] ?? null, shuffleOrder: null };
  }

  if (currentIndex + 1 < queue.length) {
    return { videoId: queue[currentIndex + 1] as string, shuffleOrder: null };
  }

  if (request.mode === 'repeat') {
    return { videoId: queue[0] ?? null, shuffleOrder: null };
  }

  return { videoId: null, shuffleOrder: null };
}

export function findNextPlayableTrack(
  request: PlaybackRequest,
  excludedIds: ReadonlySet<string>,
  rng: RandomSource = Math.random
): { videoId: string | null; shuffleOrder: string[] | null; skipped: number } {
  let state = request;
  let skipped = 0;
  const attempts = uniqueQueueIds(request.queueIds).length;

  for (let index = 0; index < attempts; index += 1) {
    const step = getNextTrackId(state, rng);

    if (!step.videoId) {
      return { videoId: null, shuffleOrder: step.shuffleOrder, skipped };
    }

    if (!excludedIds.has(step.videoId)) {
      return { videoId: step.videoId, shuffleOrder: step.shuffleOrder, skipped };
    }

    skipped += 1;
    state = {
      ...state,
      currentId: step.videoId,
      shuffleOrder: step.shuffleOrder,
    };
  }

  return { videoId: null, shuffleOrder: state.shuffleOrder, skipped };
}

export function getPreviousTrackId(request: PlaybackRequest): string | null {
  const queue = uniqueQueueIds(request.queueIds);

  if (queue.length === 0) {
    return null;
  }

  if (request.mode === 'shuffle') {
    const order = effectiveShuffleOrder(request, Math.random);
    const currentIndex = request.currentId && order ? order.indexOf(request.currentId) : -1;

    return currentIndex > 0 ? (order?.[currentIndex - 1] ?? null) : null;
  }

  const currentIndex = request.currentId ? queue.indexOf(request.currentId) : -1;

  if (currentIndex > 0) {
    return queue[currentIndex - 1] ?? null;
  }

  if (currentIndex === 0 && request.mode === 'repeat') {
    return queue[queue.length - 1] ?? null;
  }

  return null;
}
