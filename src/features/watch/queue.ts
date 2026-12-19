export function getNextVideoId(currentVideoId: string, queueIds: string[]): string | null {
  if (queueIds.length === 0) {
    return null;
  }

  const currentIndex = queueIds.indexOf(currentVideoId);

  if (currentIndex >= 0) {
    return queueIds[currentIndex + 1] ?? null;
  }

  return queueIds.find((id) => id !== currentVideoId) ?? null;
}
