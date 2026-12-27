import { DOCUMENT, InjectionToken, type WritableSignal, inject, signal } from '@angular/core';
import type { Restart } from '@models';
import { restartIn } from './release.helper';

/** The release the last answer of the api came from; nothing until one says it. */
export const API_RELEASE = new InjectionToken<WritableSignal<string | null>>('API_RELEASE', {
  factory: (): WritableSignal<string | null> => signal<string | null>(null),
});

/** The release this page was built as: the image writes it in index.html, `dev` on a developer's machine. */
export const PAGE_RELEASE = new InjectionToken<string | undefined>('PAGE_RELEASE', {
  factory: (): string | undefined => inject(DOCUMENT).querySelector<HTMLMetaElement>('meta[name=release]')?.content,
});

/** What the app wrote down before it started again on another release; nothing when somebody opened it. */
export const RESTART = new InjectionToken<Restart | undefined>('RESTART', {
  factory: (): Restart | undefined => restartIn(inject(DOCUMENT).defaultView?.history),
});
