import { type Observable, filter, fromEvent } from 'rxjs';

/**
 * Hears what another tab with the app writes in the browser. Each one holds in its memory what it has read there: the
 * first one to write again would throw away what the other has written meanwhile.
 *
 * @param document - the page.
 * @param key - where the browser keeps it.
 * @returns what says each time that it has changed; never for what this tab writes.
 */
export function writtenElsewhere({ defaultView }: Document, key: string): Observable<StorageEvent> {
  return fromEvent<StorageEvent>(defaultView!, 'storage').pipe(filter(event => event.key === key));
}
