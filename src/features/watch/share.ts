export type ShareOutcome = 'shared' | 'copied' | 'cancelled';

export async function shareOrCopy({
  url,
  title,
  text,
}: {
  url: string;
  title: string;
  text: string;
}): Promise<ShareOutcome> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text, url });
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return 'cancelled';
      }
    }
  }

  if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
    throw new Error('Sharing is not supported in this browser.');
  }

  await navigator.clipboard.writeText(url);
  return 'copied';
}
