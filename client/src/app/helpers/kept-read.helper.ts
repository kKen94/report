/**
 * Reads which stories the browser kept as read, which an older release or another hand may have written.
 *
 * @param saved - the text the browser kept; null when there is none.
 * @returns the ids of the stories, the last one read at the end.
 */
export function keptReadOf(saved: string | null): string[] {
  try {
    const ids: unknown = JSON.parse(saved ?? '[]');
    return Array.isArray(ids) ? ids.filter(id => typeof id === 'string') : [];
  } catch {
    return [];
  }
}
