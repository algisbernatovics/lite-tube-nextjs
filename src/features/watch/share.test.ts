import { afterEach, describe, expect, it, vi } from 'vitest';
import { shareOrCopy } from './share';

const payload = {
  url: 'https://ltube.vercel.app/watch?v=vidTrend001',
  title: 'Midnight Drive Mix',
  text: 'Watch Midnight Drive Mix',
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('shareOrCopy', () => {
  it('uses the native share sheet when available', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { share });

    await expect(shareOrCopy(payload)).resolves.toBe('shared');
    expect(share).toHaveBeenCalledWith(payload);
  });

  it('returns cancelled when the share sheet is dismissed', async () => {
    vi.stubGlobal('navigator', {
      share: vi.fn().mockRejectedValue(new DOMException('Aborted', 'AbortError')),
    });

    await expect(shareOrCopy(payload)).resolves.toBe('cancelled');
  });

  it('copies the URL when native sharing fails or is missing', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', {
      share: vi.fn().mockRejectedValue(new Error('Not allowed')),
      clipboard: { writeText },
    });

    await expect(shareOrCopy(payload)).resolves.toBe('copied');
    expect(writeText).toHaveBeenCalledWith(payload.url);

    vi.stubGlobal('navigator', { clipboard: { writeText } });
    await expect(shareOrCopy(payload)).resolves.toBe('copied');
  });

  it('throws when no sharing API succeeds', async () => {
    vi.stubGlobal('navigator', {});

    await expect(shareOrCopy(payload)).rejects.toThrow('Sharing is not supported');
  });
});
