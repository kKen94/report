import { DOCUMENT, Injectable, effect, inject, signal } from '@angular/core';
import { headerColorOf } from '@helpers';
import type { ThemeMode, Tint } from '@models';
import { ThemeService } from './theme.service';

/**
 * The colours of the page that is open: each has a hue of its own, and the one of the day follows the sky. They go on
 * <body>, where styles.css makes every colour of them, and on the bar of the phone over the app.
 */
@Injectable({ providedIn: 'root' })
export class TintService {
  private readonly document = inject(DOCUMENT);
  private readonly theme = inject(ThemeService);
  private readonly current = signal<Tint | undefined>(undefined);

  constructor() {
    effect(() => {
      const tint = this.current();
      // Until a page has said its colours, they are the ones index.html starts with.
      if (tint) this.apply(tint, this.theme.mode());
    });
  }

  /**
   * Colours the page.
   *
   * @param tint - the colours of the page.
   */
  use(tint: Tint): void {
    this.current.set(tint);
  }

  /**
   * Sets the colours where the browser and the stylesheet read them.
   *
   * @param tint - the colours of the page.
   * @param mode - the theme chosen: with Auto each bar follows the system, as its `media` says.
   */
  private apply(tint: Tint, mode: ThemeMode): void {
    const { body } = this.document;
    body.style.setProperty('--h', String(tint.hue));
    body.style.setProperty('--c', String(tint.chroma));
    body.toggleAttribute('data-night', tint.night);
    body.toggleAttribute('data-bright', tint.isBright ?? false);
    for (const bar of this.document.querySelectorAll<HTMLMetaElement>('meta[name=theme-color]')) {
      const isDark = mode === 'auto' ? bar.matches('[media*="dark"]') : mode === 'dark';
      bar.content = headerColorOf(tint, isDark);
    }
  }
}
