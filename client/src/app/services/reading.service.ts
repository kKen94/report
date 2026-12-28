import { DOCUMENT, Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CONSTANTS } from '@constants';
import { keptReadOf, writtenElsewhere } from '@helpers';

/** Which stories of the news the person has read. Only this browser knows: the api never does. */
@Injectable({ providedIn: 'root' })
export class ReadingService {
  private readonly document = inject(DOCUMENT);
  private readonly ids = signal<readonly string[]>(this.saved());

  /** The stories read, by their ids. */
  readonly read = this.ids.asReadonly();

  constructor() {
    writtenElsewhere(this.document, CONSTANTS.READ_STORAGE_KEY)
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.ids.set(this.saved()));
  }

  /**
   * Remembers that a story has been read.
   *
   * @param id - the story.
   */
  add(id: string): void {
    if (this.ids().includes(id)) return;
    // The oldest ones are of days gone by: nobody asks for them any more.
    this.ids.update(ids => [...ids, id].slice(-CONSTANTS.NEWS.READ_KEPT));
    try {
      this.document.defaultView?.localStorage.setItem(CONSTANTS.READ_STORAGE_KEY, JSON.stringify(this.ids()));
    } catch {
      // The browser refused its storage: it holds until the app closes.
    }
  }

  /**
   * Reads what the browser kept.
   *
   * @returns the stories read; none when the browser refuses its storage.
   */
  private saved(): string[] {
    try {
      return keptReadOf(this.document.defaultView?.localStorage.getItem(CONSTANTS.READ_STORAGE_KEY) ?? null);
    } catch {
      return [];
    }
  }
}
