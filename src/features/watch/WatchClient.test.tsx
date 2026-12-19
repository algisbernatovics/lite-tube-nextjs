// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearFavorites, toggleFavorite } from '@/features/favorites/store';
import type { VideoDetails } from '@/lib/youtube/types';
import { WatchClient } from './WatchClient';

type FakePlayer = {
  loadVideoById: ReturnType<typeof vi.fn>;
  seekTo: ReturnType<typeof vi.fn>;
  playVideo: ReturnType<typeof vi.fn>;
};

const bridge = vi.hoisted(() => ({
  onReady: null as null | ((player: FakePlayer) => void),
  onStateChange: null as null | ((state: number, player: FakePlayer) => void),
  onError: null as null | ((code: number, player: FakePlayer) => void),
}));

vi.mock('./YouTubePlayer', () => ({
  allowIframeAutoplay: vi.fn(),
  YouTubePlayerView: ({
    onReady,
    onStateChange,
    onError,
    children,
  }: {
    onReady?: (player: FakePlayer) => void;
    onStateChange?: (state: number, player: FakePlayer) => void;
    onError?: (code: number, player: FakePlayer) => void;
    children?: ReactNode;
  }) => {
    bridge.onReady = onReady ?? null;
    bridge.onStateChange = onStateChange ?? null;
    bridge.onError = onError ?? null;
    return <div data-testid="player">{children}</div>;
  },
}));

const VIDEO_A = 'vidTest0001';
const VIDEO_B = 'vidTest0002';
const VIDEO_C = 'vidTest0003';
const PLAYLIST_ID = 'PLtest0000000001';

function video(id: string, title = `Video ${id}`): VideoDetails {
  return {
    id,
    title,
    channelTitle: 'Test channel',
    thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    description: '',
    durationSeconds: 60,
    viewCount: null,
    publishedAt: null,
  };
}

function favorite(id: string) {
  return {
    id,
    title: `Video ${id}`,
    channelTitle: 'Test channel',
    thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    durationSeconds: 60,
  };
}

let player: FakePlayer;
let fetchMock: ReturnType<typeof vi.fn>;

function connectPlayer() {
  act(() => {
    bridge.onReady?.(player);
  });
}

function endVideo() {
  act(() => {
    bridge.onStateChange?.(0, player);
  });
}

function playerError(code: number) {
  act(() => {
    bridge.onError?.(code, player);
  });
}

beforeEach(() => {
  window.history.replaceState(null, '', '/');
  bridge.onReady = null;
  bridge.onStateChange = null;
  bridge.onError = null;
  clearFavorites();

  player = {
    loadVideoById: vi.fn().mockResolvedValue(undefined),
    seekTo: vi.fn(),
    playVideo: vi.fn().mockResolvedValue(undefined),
  };

  fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const id = input.toString().split('/').pop() ?? VIDEO_A;
    return {
      ok: true,
      json: async () => video(id),
    };
  });
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  clearFavorites();
});

describe('WatchClient playlist playback', () => {
  it('shows the playlist bar and auto-advances through the queue', async () => {
    render(
      <WatchClient
        initialVideo={video(VIDEO_A, 'First video')}
        playlist={{ kind: 'youtube', id: PLAYLIST_ID, title: 'Test playlist' }}
        queueIds={[VIDEO_A, VIDEO_B, VIDEO_C]}
      />
    );

    expect(screen.getByRole('link', { name: 'Test playlist' })).toHaveAttribute(
      'href',
      `/playlist?list=${PLAYLIST_ID}`
    );
    expect(screen.getByText('1 of 3')).toBeVisible();
    expect(screen.getByRole('button', { name: 'None' })).toHaveAttribute('aria-pressed', 'true');

    connectPlayer();
    endVideo();

    expect(player.loadVideoById).toHaveBeenCalledWith(VIDEO_B);
    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1, name: `Video ${VIDEO_B}` })).toBeVisible()
    );
    expect(screen.getByText('2 of 3')).toBeVisible();
    expect(window.location.search).toBe(`?v=${VIDEO_B}&list=${PLAYLIST_ID}`);

    endVideo();
    expect(player.loadVideoById).toHaveBeenLastCalledWith(VIDEO_C);

    endVideo();
    expect(screen.getByRole('button', { name: 'Replay' })).toBeVisible();
    expect(player.loadVideoById).toHaveBeenCalledTimes(2);
  });

  it('wraps to the first video in repeat mode and keeps the mode in the URL', async () => {
    render(
      <WatchClient
        initialVideo={video(VIDEO_C)}
        playlist={{ kind: 'youtube', id: PLAYLIST_ID, title: 'Test playlist' }}
        queueIds={[VIDEO_A, VIDEO_B, VIDEO_C]}
        initialMode="repeat"
      />
    );

    expect(screen.getByRole('button', { name: 'Repeat' })).toHaveAttribute('aria-pressed', 'true');
    connectPlayer();
    endVideo();

    expect(player.loadVideoById).toHaveBeenCalledWith(VIDEO_A);
    expect(window.location.search).toBe(`?v=${VIDEO_A}&list=${PLAYLIST_ID}&mode=repeat`);
  });

  it('changes playback mode in the URL and shuffles to another queued video', async () => {
    render(
      <WatchClient
        initialVideo={video(VIDEO_A)}
        playlist={{ kind: 'youtube', id: PLAYLIST_ID, title: 'Test playlist' }}
        queueIds={[VIDEO_A, VIDEO_B, VIDEO_C]}
      />
    );

    connectPlayer();
    act(() => {
      screen.getByRole('button', { name: 'Shuffle' }).click();
    });

    expect(screen.getByRole('button', { name: 'Shuffle' })).toHaveAttribute('aria-pressed', 'true');
    expect(window.location.search).toBe(`?v=${VIDEO_A}&list=${PLAYLIST_ID}&mode=shuffle`);

    act(() => {
      screen.getByRole('button', { name: 'Next video in playlist' }).click();
    });

    const target = player.loadVideoById.mock.calls[0]?.[0];
    expect([VIDEO_B, VIDEO_C]).toContain(target);
    expect(target).not.toBe(VIDEO_A);

    await waitFor(() => {
      expect(window.location.search).toBe(
        `?v=${target}&list=${PLAYLIST_ID}&mode=shuffle`
      );
    });
  });

  it('uses the local favorites queue in favorites mode', async () => {
    toggleFavorite(favorite(VIDEO_B));
    toggleFavorite(favorite(VIDEO_A));

    render(
      <WatchClient
        initialVideo={video(VIDEO_A)}
        playlist={{ kind: 'favorites' }}
        queueIds={[]}
      />
    );

    expect(screen.getByRole('link', { name: 'Favorites' })).toHaveAttribute('href', '/favorites');
    await waitFor(() => expect(screen.getByText('1 of 2')).toBeVisible());

    connectPlayer();
    endVideo();

    expect(player.loadVideoById).toHaveBeenCalledWith(VIDEO_B);
    await waitFor(() =>
      expect(window.location.search).toBe(`?v=${VIDEO_B}&list=favorites`)
    );
  });

  it('skips an age-restricted embedded video with error 150 and continues the playlist', async () => {
    render(
      <WatchClient
        initialVideo={video(VIDEO_A, 'Age restricted video')}
        playlist={{ kind: 'youtube', id: PLAYLIST_ID, title: 'Test playlist' }}
        queueIds={[VIDEO_A, VIDEO_B, VIDEO_C]}
      />
    );

    connectPlayer();
    playerError(150);

    expect(player.loadVideoById).toHaveBeenCalledWith(VIDEO_B);
    expect(screen.getByRole('status')).toHaveTextContent(
      /Skipped Age restricted video because it can't be embedded/
    );

    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1, name: `Video ${VIDEO_B}` })).toBeVisible()
    );
    expect(screen.getByText('2 of 3')).toBeVisible();
    expect(window.location.search).toBe(`?v=${VIDEO_B}&list=${PLAYLIST_ID}`);
  });

  it('stops with a YouTube fallback when every queued video cannot be embedded', async () => {
    render(
      <WatchClient
        initialVideo={video(VIDEO_A, 'First blocked')}
        playlist={{ kind: 'youtube', id: PLAYLIST_ID, title: 'Test playlist' }}
        queueIds={[VIDEO_A, VIDEO_B]}
      />
    );

    connectPlayer();
    playerError(150);
    expect(player.loadVideoById).toHaveBeenCalledTimes(1);

    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1, name: `Video ${VIDEO_B}` })).toBeVisible()
    );
    playerError(150);

    expect(screen.getByRole('alert')).toHaveTextContent("This video can't be embedded");
    const fallback = screen.getByRole('link', { name: 'Watch on YouTube' });
    expect(fallback).toHaveAttribute(
      'href',
      `https://www.youtube.com/watch?v=${VIDEO_B}&list=${PLAYLIST_ID}`
    );
    expect(player.loadVideoById).toHaveBeenCalledTimes(1);
  });

  it('does not loop forever when a single-item queue is unembeddable', () => {
    render(
      <WatchClient
        initialVideo={video(VIDEO_A)}
        playlist={{ kind: 'youtube', id: PLAYLIST_ID, title: 'Test playlist' }}
        queueIds={[VIDEO_A]}
        initialMode="repeat"
      />
    );

    connectPlayer();
    playerError(150);

    expect(screen.getByRole('alert')).toBeVisible();
    expect(player.loadVideoById).not.toHaveBeenCalled();
  });

  it('shows a playback error without auto-skipping on non-embed player errors', () => {
    render(
      <WatchClient
        initialVideo={video(VIDEO_A)}
        playlist={{ kind: 'youtube', id: PLAYLIST_ID, title: 'Test playlist' }}
        queueIds={[VIDEO_A, VIDEO_B]}
      />
    );

    connectPlayer();
    playerError(5);

    expect(screen.getByRole('alert')).toHaveTextContent('Playback failed in this browser');
    expect(player.loadVideoById).not.toHaveBeenCalled();
  });
});
