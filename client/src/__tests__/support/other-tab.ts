/**
 * Writes in the browser as another tab with the app does: this one is told of it.
 *
 * @param key - where.
 * @param value - what; nothing to take it away.
 */
export function writeFromAnotherTab(key: string, value: string | null): void {
  if (value === null) localStorage.removeItem(key);
  else localStorage.setItem(key, value);
  window.dispatchEvent(new StorageEvent('storage', { key, newValue: value }));
}
