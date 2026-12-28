import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  type ApplicationConfig,
  isDevMode,
  provideBrowserGlobalErrorListeners,
  provideEnvironmentInitializer,
  provideZonelessChangeDetection,
} from '@angular/core';
import {
  PreloadAllModules,
  provideRouter,
  withInMemoryScrolling,
  withPreloading,
  withViewTransitions,
} from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { backFromServer, focusOnceDrawn, scrollBackOnceDrawn } from '@helpers';
import { errorInterceptor, releaseInterceptor } from '@interceptors';
import { APP_ROUTES } from './app.routes';

/**
 * The app's providers.
 *
 * - Change detection without zone.js: a signal read in a template, or an event, tells Angular what to refresh.
 * - The router takes back to the point where a page was left, goes to the part of a page an address names, and loads the
 *   pages not open yet once the first one is, so each opens at once. A page opens out of the tile that leads to it, where
 *   the browser can (view transitions, styles.css), and takes the focus.
 * - HTTP through the fetch backend, Angular's default since version 22 (`withFetch()` is deprecated): the app reports
 *   no upload progress, the one thing `withXhr()` would add. Every failed request becomes an `ApiError`, and every
 *   answer says which release the api runs.
 * - The service worker keeps the app on the phone, not the data, and every page opens from there. It is Angular's, with a
 *   net under it (public/service-worker.js). It is off on `ng serve`, and registers once the app is stable, so it does
 *   not compete with the first page for the network.
 */
export const APP_CONFIG: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    provideRouter(
      APP_ROUTES,
      withInMemoryScrolling({ anchorScrolling: 'enabled', scrollPositionRestoration: 'enabled' }),
      withPreloading(PreloadAllModules),
      withViewTransitions({ skipInitialTransition: true }),
    ),
    provideEnvironmentInitializer(backFromServer),
    provideEnvironmentInitializer(scrollBackOnceDrawn),
    provideEnvironmentInitializer(focusOnceDrawn),
    provideHttpClient(withInterceptors([errorInterceptor, releaseInterceptor])),
    provideServiceWorker('service-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
};
