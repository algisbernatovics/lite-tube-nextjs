import { describe, expect, it } from 'vitest';
import {
  createShuffleOrder,
  findNextPlayableTrack,
  getNextTrackId,
  getPreviousTrackId,
} from './playback';

const queue = ['a', 'b', 'c', 'd'];

function seededRandom(seed = 42) {
  let state = seed >>> 0;

  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function request(overrides: Partial<Parameters<typeof getNextTrackId>[0]> = {}) {
  return {
    queueIds: queue,
    currentId: 'b',
    mode: 'none' as const,
    shuffleOrder: null,
    ...overrides,
  };
}

describe('playback modes', () => {
  it('plays in order and stops at the end in none mode', () => {
    expect(getNextTrackId(request())).toEqual({ videoId: 'c', shuffleOrder: null });
    expect(getPreviousTrackId(request())).toBe('a');
    expect(getNextTrackId(request({ currentId: 'd' }))).toEqual({
      videoId: null,
      shuffleOrder: null,
    });
    expect(getPreviousTrackId(request({ currentId: 'a' }))).toBeNull();
  });

  it('loops both ways in repeat mode', () => {
    expect(getNextTrackId(request({ currentId: 'd', mode: 'repeat' }))).toEqual({
      videoId: 'a',
      shuffleOrder: null,
    });
    expect(getPreviousTrackId(request({ currentId: 'a', mode: 'repeat' }))).toBe('d');
  });

  it('starts at the first queue item when the current video is outside the queue', () => {
    expect(getNextTrackId(request({ currentId: 'outside' }))).toEqual({
      videoId: 'a',
      shuffleOrder: null,
    });
    expect(getPreviousTrackId(request({ currentId: 'outside' }))).toBeNull();
  });

  it('returns null for empty queues', () => {
    expect(getNextTrackId(request({ queueIds: [] }))).toEqual({
      videoId: null,
      shuffleOrder: null,
    });
    expect(getPreviousTrackId(request({ queueIds: [] }))).toBeNull();
  });

  it('shuffles every other item once before reshuffling', () => {
    const rng = seededRandom(7);
    let state = request({ mode: 'shuffle', shuffleOrder: null });
    const shuffled = createShuffleOrder(state.queueIds, state.currentId, rng);
    expect(shuffled[0]).toBe('b');
    state = { ...state, shuffleOrder: shuffled };

    const played = ['b'];
    for (let index = 0; index < 3; index += 1) {
      const step = getNextTrackId(state, rng);
      expect(step.videoId).not.toBeNull();
      expect(played).not.toContain(step.videoId);
      played.push(step.videoId as string);
      state = { ...state, currentId: step.videoId, shuffleOrder: step.shuffleOrder };
    }

    expect(new Set(played)).toEqual(new Set(queue));

    const reshuffled = getNextTrackId(state, rng);
    expect(reshuffled.videoId).not.toBe(state.currentId);
    expect(reshuffled.shuffleOrder?.[0]).toBe(reshuffled.videoId);
  });

  it('walks backwards through the shuffled order', () => {
    const rng = seededRandom(11);
    const order = createShuffleOrder(queue, 'b', rng);
    const next = getNextTrackId(request({ mode: 'shuffle', shuffleOrder: order }), rng);
    const currentId = next.videoId as string;

    expect(
      getPreviousTrackId(
        request({ currentId, mode: 'shuffle', shuffleOrder: next.shuffleOrder })
      )
    ).toBe('b');
  });

  it('skips excluded unavailable videos and returns the next playable one', () => {
    const result = findNextPlayableTrack(request(), new Set(['c']));
    expect(result).toEqual({ videoId: 'd', shuffleOrder: null, skipped: 1 });
  });

  it('stops when every queued video is unavailable', () => {
    const result = findNextPlayableTrack(
      request({ currentId: 'a', mode: 'repeat' }),
      new Set(queue)
    );
    expect(result.videoId).toBeNull();
    expect(result.skipped).toBe(queue.length);
  });

  it('finds a playable shuffled video while skipping excluded ones', () => {
    const rng = seededRandom(13);
    const result = findNextPlayableTrack(
      request({ mode: 'shuffle' }),
      new Set(['b', 'c', 'd']),
      rng
    );
    expect(result.videoId).toBe('a');
    expect(result.skipped).toBeGreaterThanOrEqual(1);
    expect(result.shuffleOrder).toContain('a');
  });

  it('returns null for an empty queue when finding a playable track', () => {
    expect(
      findNextPlayableTrack(request({ queueIds: [] }), new Set(['a']))
    ).toEqual({ videoId: null, shuffleOrder: null, skipped: 0 });
  });

  it('keeps a single-item queue replayable in repeat and shuffle modes', () => {
    const single = request({ queueIds: ['a'], currentId: 'a' });
    expect(getNextTrackId({ ...single, mode: 'repeat' })).toEqual({
      videoId: 'a',
      shuffleOrder: null,
    });
    expect(
      getNextTrackId({ ...single, mode: 'shuffle', shuffleOrder: ['a'] }, seededRandom())
    ).toEqual({ videoId: 'a', shuffleOrder: ['a'] });
  });
});
