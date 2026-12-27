import { DOCUMENT, provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SwUpdate } from '@angular/service-worker';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CONSTANTS } from '@constants';
import { API_RELEASE, PAGE_RELEASE, RESTART } from '@helpers';
import type { Restart } from '@models';
import { ClockService, ReleaseService } from '@services';

describe('Given the app, built as one release', () => {
  const reload = vi.fn<() => void>();
  const replaceState = vi.fn<History['replaceState']>();
  const checkForUpdate = vi.fn<() => Promise<boolean>>();
  const minute = signal(0);
  const release = signal<string | null>(null);
  const page = {
    hidden: false,
    querySelector: vi.fn<(selector: string) => object | null>(),
    defaultView: {
      scrollY: 640,
      navigator: { userActivation: { isActive: false } },
      history: { state: null, replaceState },
      location: { reload },
    },
  };

  /** Lets the service follow what has just happened, the download of another release included. */
  const settle = async (): Promise<void> => {
    TestBed.tick();
    await vi.advanceTimersByTimeAsync(0);
  };

  /**
   * Opens the app.
   *
   * @param restart - what it wrote down before it started again; nothing when somebody opens it.
   * @param ours - the release of the page.
   * @returns the service.
   */
  const open = async (restart?: Restart, ours: string | undefined = 'old'): Promise<ReleaseService> => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        { provide: SwUpdate, useValue: { checkForUpdate } },
        { provide: DOCUMENT, useValue: page },
        { provide: ClockService, useValue: { now: minute } },
        { provide: PAGE_RELEASE, useValue: ours },
        { provide: API_RELEASE, useValue: release },
        { provide: RESTART, useValue: restart },
      ],
    });
    const service = TestBed.inject(ReleaseService);
    await settle();
    return service;
  };

  /** A minute goes by with the app open. */
  const waitAMinute = async (): Promise<void> => {
    minute.update(last => last + 1);
    await settle();
  };

  beforeEach(() => {
    vi.useFakeTimers();
    checkForUpdate.mockReset().mockResolvedValue(true);
    page.querySelector.mockReset().mockReturnValue(null);
    reload.mockReset();
    page.hidden = false;
    page.defaultView.navigator.userActivation.isActive = false;
    release.set(null);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('Then it stays as it is while the api runs the same one, or has not answered yet', async () => {
    expect.assertions(2);
    await open();

    release.set('old');
    await settle();

    expect(checkForUpdate).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
  });

  it('Then as soon as the api answers with another it downloads it, and only then starts again', async () => {
    expect.assertions(4);
    let arrive = (_isThere: boolean): void => undefined;
    checkForUpdate.mockReturnValue(new Promise(resolve => (arrive = resolve)));
    await open();

    release.set('new');
    await settle();

    expect(checkForUpdate).toHaveBeenCalledExactlyOnceWith();
    expect(reload).not.toHaveBeenCalled();

    arrive(true);
    await settle();

    expect(replaceState).toHaveBeenLastCalledWith({ restart: { release: 'new', top: 640 } }, '');
    expect(reload).toHaveBeenCalledExactlyOnceWith();
  });

  it('Then a person who comes back during the download does not begin another', async () => {
    expect.assertions(2);
    let arrive = (_isThere: boolean): void => undefined;
    checkForUpdate.mockReturnValue(new Promise(resolve => (arrive = resolve)));
    const service = await open();
    release.set('new');
    await settle();

    service.comeBack();
    await waitAMinute();

    expect(checkForUpdate).toHaveBeenCalledExactlyOnceWith();

    arrive(true);
    await settle();

    expect(reload).toHaveBeenCalledExactlyOnceWith();
  });

  it('Then it starts again even when the download fails, as with no service worker', async () => {
    expect.assertions(1);
    checkForUpdate.mockRejectedValue(new Error('No service worker.'));
    await open();

    release.set('new');
    await settle();

    expect(reload).toHaveBeenCalledExactlyOnceWith();
  });

  it('Then it does not wait for a download that never ends', async () => {
    expect.assertions(2);
    checkForUpdate.mockReturnValue(new Promise(() => undefined));
    await open();
    release.set('new');
    await settle();

    await vi.advanceTimersByTimeAsync(CONSTANTS.DOWNLOAD_TIMEOUT_MS - 1);

    expect(reload).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);

    expect(reload).toHaveBeenCalledExactlyOnceWith();
  });

  it.each([
    [
      'has just touched it',
      (isBusy: boolean): void => void (page.defaultView.navigator.userActivation.isActive = isBusy),
    ],
    ['has a sheet open', (isBusy: boolean): void => void page.querySelector.mockReturnValue(isBusy ? {} : null)],
    ['is not looking at it', (isBusy: boolean): void => void (page.hidden = isBusy)],
  ])('Then it waits while the person %s, and looks again every minute', async (_what, setBusy) => {
    expect.assertions(3);
    setBusy(true);
    await open();
    release.set('new');
    await settle();
    await waitAMinute();

    expect(reload).not.toHaveBeenCalled();

    setBusy(false);
    await settle();

    expect(reload, 'nobody has told the app yet').not.toHaveBeenCalled();

    await waitAMinute();

    expect(reload).toHaveBeenCalledExactlyOnceWith();
  });

  it('Then somebody who begins to use it during the download is not interrupted', async () => {
    expect.assertions(2);
    checkForUpdate.mockImplementation(() => {
      page.defaultView.navigator.userActivation.isActive = true;
      return Promise.resolve(true);
    });
    await open();
    release.set('new');
    await settle();

    expect(reload).not.toHaveBeenCalled();

    checkForUpdate.mockResolvedValue(false);
    page.defaultView.navigator.userActivation.isActive = false;
    await waitAMinute();

    expect(reload).toHaveBeenCalledExactlyOnceWith();
  });

  it('Then one that started again and is still the old one leaves it there, until the person comes back', async () => {
    expect.assertions(3);
    const service = await open({ release: 'new', top: 0 });
    release.set('new');
    await settle();
    await waitAMinute();

    expect(reload, 'it would start again for ever').not.toHaveBeenCalled();

    page.hidden = true;
    service.comeBack();
    await settle();

    expect(reload, 'the person has just left').not.toHaveBeenCalled();

    page.hidden = false;
    service.comeBack();
    await settle();

    expect(reload).toHaveBeenCalledExactlyOnceWith();
  });

  it('Then one release that did not come does not stop the next', async () => {
    expect.assertions(1);
    await open({ release: 'new', top: 0 });

    release.set('newer');
    await settle();

    expect(reload).toHaveBeenCalledExactlyOnceWith();
  });

  it('Then a page that does not say its release never starts again', async () => {
    expect.assertions(1);
    await open(undefined, '');

    release.set('new');
    await settle();

    expect(reload).not.toHaveBeenCalled();
  });
});
