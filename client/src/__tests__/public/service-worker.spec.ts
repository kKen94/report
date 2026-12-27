import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { INSTALLED_PAGE, NEXT_MANIFEST, NEXT_PAGE, PAGE_LIMIT_MS } from '../mocks/installed-app.mock';
import { type InstalledApp, installApp } from '../support/installed-app';

/**
 * @param body - what a server says.
 * @param status - its status.
 * @param type - what kind of text it is.
 * @returns a network where every request gets that answer.
 */
function always(body: string, status = 200, type = 'text/html'): () => Promise<Response> {
  return () => Promise.resolve(new Response(body, { status, headers: { 'Content-Type': type } }));
}

/**
 * Has the server run the next release.
 *
 * @param app - the app on the phone.
 * @param page - what comes down as its page.
 */
function publish(app: InstalledApp, page: () => Promise<Response>): void {
  const list = always(JSON.stringify(NEXT_MANIFEST), 200, 'application/json');
  app.setNetwork(path => (path === '/ngsw.json' ? list() : page()));
}

const lost = (): Promise<Response> => Promise.reject(new TypeError('Failed to fetch'));

describe('Given the app installed on a phone, with its service worker', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('Then it is the one the app registers, and pages open from the phone', () => {
    expect.assertions(2);
    const config = readFileSync(resolve(import.meta.dirname, '../../app/app.config.ts'), 'utf8');

    expect(config).toContain("provideServiceWorker('service-worker.js'");
    // Angular's own way, when nothing is said: the other one asks the network first.
    expect(readFileSync(resolve(import.meta.dirname, '../../../ngsw-config.json'), 'utf8')).not.toContain('freshness');
  });

  it.each([
    ['a server that has another page', always('the page of the server')],
    ['no network', lost],
    ['a network that never answers', (): Promise<Response> => new Promise(() => undefined)],
    ['a proxy with no app behind', always('Bad Gateway', 502)],
  ])('Then with %s a page is the one kept on the phone, at once', async (_what, network) => {
    expect.assertions(1);
    const app = await installApp();
    app.setNetwork(network);

    await expect(app.open('/agenda')).resolves.toBe(INSTALLED_PAGE);
  });

  it('Then what a page asks the server for has no limit here, since each page sets its own', async () => {
    expect.assertions(1);
    const app = await installApp();
    app.setNetwork(
      path => new Promise(resolve => setTimeout(resolve, PAGE_LIMIT_MS * 10, new Response(`late ${path}`))),
    );

    const asked = app.ask('/api/report');
    await vi.advanceTimersByTimeAsync(PAGE_LIMIT_MS * 10);

    await expect(asked).resolves.toBe('late /api/report');
  });

  it('Then a page of the server that is not the app’s is the server’s', async () => {
    expect.assertions(1);
    const app = await installApp();

    await expect(app.open('/api/docs')).resolves.toBe('the page of the server');
  });

  it('Then another release opens once it has come down', async () => {
    expect.assertions(2);
    const app = await installApp();
    publish(app, always(NEXT_PAGE));

    await expect(app.update()).resolves.toBe(true);
    await expect(app.open('/agenda')).resolves.toBe(NEXT_PAGE);
  });

  it.each([
    ['a proxy with no app behind', always('404 page not found', 404, 'text/plain')],
    ['a server in trouble', always('Bad Gateway', 502)],
    ['the login, which refuses', always('{}', 401, 'application/json')],
    ['the login, which answers with its page', always('<h1>Login</h1>')],
  ])('Then %s, asked for another release, leaves the app on the phone', async (_what, network) => {
    expect.assertions(4);
    const app = await installApp();
    app.setNetwork(network);

    await expect(app.update()).resolves.toBe(false);
    expect(app.isInstalled()).toBe(true);

    app.setNetwork(lost);

    await expect(app.open('/agenda')).resolves.toBe(INSTALLED_PAGE);
    await expect(app.ask('/index.html')).resolves.toBe(INSTALLED_PAGE);
  });

  describe('When a release comes down in part, and Angular’s worker leaves the pages to the network', () => {
    /** @returns the app on the phone, after that. */
    const installHalf = async (): Promise<InstalledApp> => {
      const app = await installApp();
      publish(app, lost);
      await app.update();
      return app;
    };

    it.each([
      ['no network', lost],
      ['a proxy with no app behind', always('404 page not found', 404)],
      ['a server in trouble', always('Bad Gateway', 502)],
    ])('Then with %s the page and its files are still the ones on the phone', async (_what, network) => {
      expect.assertions(1);
      const app = await installHalf();
      app.setNetwork(network);

      await expect(app.open('/agenda')).resolves.toBe(INSTALLED_PAGE);
    });

    it('Then without a network its files are too', async () => {
      expect.assertions(2);
      const app = await installHalf();
      app.setNetwork(lost);

      await expect(app.ask('/index.html')).resolves.toBe(INSTALLED_PAGE);
      // What is not there stays missing.
      await expect(app.ask('/other.js')).resolves.toBe('');
    });

    it('Then with a network that never answers the page opens once the limit has passed', async () => {
      expect.assertions(2);
      const app = await installHalf();
      app.setNetwork(() => new Promise(() => undefined));
      const opened = vi.fn();
      void app.open('/agenda').then(opened);

      await vi.advanceTimersByTimeAsync(PAGE_LIMIT_MS - 1);

      expect(opened).not.toHaveBeenCalled();

      await vi.advanceTimersByTimeAsync(1);

      expect(opened).toHaveBeenCalledExactlyOnceWith(INSTALLED_PAGE);
    });

    it('Then with a server that answers the page is the server’s', async () => {
      expect.assertions(1);
      const app = await installHalf();
      app.setNetwork(always('the page of the server'));

      await expect(app.open('/agenda')).resolves.toBe('the page of the server');
    });
  });
});
