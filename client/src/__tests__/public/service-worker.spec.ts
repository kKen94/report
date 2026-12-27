import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { INSTALLED_PAGE, PAGE_LIMIT_MS } from '../mocks/installed-app.mock';
import { installApp } from '../support/installed-app';

describe('Given the app installed on a phone, with its service worker', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('Then it is the one the app registers', () => {
    expect.assertions(1);
    const config = readFileSync(resolve(import.meta.dirname, '../../app/app.config.ts'), 'utf8');

    expect(config).toContain("provideServiceWorker('service-worker.js'");
  });

  it('Then a page that opens is the one the server answers: a new release, or the login', async () => {
    expect.assertions(1);
    const app = await installApp();

    await expect(app.open('/agenda')).resolves.toBe('the page of the server');
  });

  it('Then with no network it is the one kept on the phone, at once', async () => {
    expect.assertions(1);
    const app = await installApp();
    app.setNetwork(() => Promise.reject(new TypeError('Failed to fetch')));

    await expect(app.open('/agenda')).resolves.toBe(INSTALLED_PAGE);
  });

  it('Then with a network that never answers it is the one kept on the phone, once the limit has passed', async () => {
    expect.assertions(2);
    const app = await installApp();
    app.setNetwork(() => new Promise(() => undefined));
    const opened = vi.fn();
    void app.open('/agenda').then(opened);

    await vi.advanceTimersByTimeAsync(PAGE_LIMIT_MS - 1);

    expect(opened).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);

    expect(opened).toHaveBeenCalledExactlyOnceWith(INSTALLED_PAGE);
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
});
