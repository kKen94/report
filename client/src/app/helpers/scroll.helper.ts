import { ViewportScroller } from '@angular/common';
import { EnvironmentInjector, afterNextRender, inject } from '@angular/core';
import { Router, Scroll } from '@angular/router';
import { CONSTANTS } from '@constants';
import { RESTART } from './release-tokens.helper';

/**
 * Takes a page back to the point where it was left, once it is drawn. The router does it a moment before: the page is
 * often still empty then, too short to scroll, and it would stay at its top. The first page of an app that has started
 * again by itself goes back too, which the router does not know.
 *
 * The parts of a page an address names stop under the header, which stays on top.
 *
 * Call it where `inject()` works, as the app starts.
 */
export function scrollBackOnceDrawn(): void {
  const injector = inject(EnvironmentInjector);
  const viewport = inject(ViewportScroller);
  let top = inject(RESTART)?.top;
  viewport.setOffset([0, CONSTANTS.HEADER_SPACE_PX]);
  inject(Router).events.subscribe(event => {
    if (!(event instanceof Scroll)) return;
    const position = event.position ?? (top === undefined ? null : ([0, top] as [number, number]));
    top = undefined;
    if (position) afterNextRender(() => viewport.scrollToPosition(position), { injector });
  });
}
