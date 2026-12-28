import { EnvironmentInjector, afterNextRender, inject } from '@angular/core';
import { Router, Scroll } from '@angular/router';

/**
 * Gives the focus to a page that opens, once it is drawn: what was pressed goes away with the page before, and the focus
 * would be left on nothing. It goes on the title of the page, which a screen reader then says; after a step back it goes
 * on the tile that opened the page, so that the person goes on from where they were.
 *
 * Something that is still there keeps it, such as a link of the header, and so does the part of a page an address names.
 *
 * Call it where `inject()` works, as the app starts.
 */
export function focusOnceDrawn(): void {
  const injector = inject(EnvironmentInjector);
  const router = inject(Router);
  router.events.subscribe(event => {
    const here = router.lastSuccessfulNavigation();
    if (!(event instanceof Scroll) || event.anchor !== null || !here?.previousNavigation) return;
    const from = here.trigger === 'popstate' ? here.previousNavigation.finalUrl?.toString() : undefined;
    afterNextRender(
      () => {
        if (document.activeElement !== document.body) return;
        const tiles = [...document.querySelectorAll<HTMLElement>('a.tile')];
        const tile = tiles.find(each => from !== undefined && each.getAttribute('href') === from);
        // The page is already where it has to be (scroll.helper.ts).
        (tile ?? document.querySelector<HTMLElement>('main h1'))?.focus({ preventScroll: true });
      },
      { injector },
    );
  });
}
