import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SwPush } from '@angular/service-worker';
import { BehaviorSubject, type Observable, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CONSTANTS } from '@constants';
import { errorInterceptor } from '@interceptors';
import { NoticeService } from '@services';
import { DEVICE } from '../mocks/notice.mock';

/** The address a browser gives for this device, as the service reads it. */
type Address = Pick<PushSubscription, 'endpoint' | 'toJSON'>;

describe('Given the morning notice', () => {
  let http: HttpTestingController;
  const subscription = new BehaviorSubject<Address | null>(null);
  const requestSubscription = vi.fn<(options: { serverPublicKey: string }) => Promise<Address>>();
  const unsubscribe = vi.fn<() => Promise<void>>();
  /** The question the browser puts to the person, and the answer. */
  const requestPermission = vi.fn<() => Promise<NotificationPermission>>();

  /**
   * Opens the app on a device.
   *
   * @param isEnabled - whether its browser receives notices.
   * @param address$ - what it says of its address.
   * @returns the service.
   */
  const open = (isEnabled = true, address$: Observable<Address | null> = subscription): NoticeService => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: SwPush, useValue: { isEnabled, subscription: address$, requestSubscription, unsubscribe } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    return TestBed.inject(NoticeService);
  };

  const settle = (): Promise<void> => new Promise(resolve => setTimeout(resolve));

  /**
   * Has the browser keep a notice asked for on an earlier visit.
   *
   * @param time - when it arrives.
   * @param endpoint - the address the api was given.
   */
  const keepNotice = (time: string, endpoint = DEVICE.endpoint): void => {
    localStorage.setItem(CONSTANTS.NOTICE_STORAGE_KEY, JSON.stringify({ endpoint, time }));
  };

  /**
   * Answers the one request there is.
   *
   * @param body - the answer.
   * @returns what was asked: the method, the address and the body.
   */
  const answer = async (body: object | null): Promise<unknown[]> => {
    await settle();
    const asked = http.expectOne(() => true);
    asked.flush(body);
    await settle();
    return [asked.request.method, asked.request.url, asked.request.body as unknown];
  };

  beforeEach(() => {
    localStorage.clear();
    subscription.next(null);
    vi.stubGlobal('PushManager', class {});
    vi.stubGlobal('Notification', { permission: 'default', requestPermission });
    requestPermission.mockResolvedValue('granted');
    requestSubscription.mockImplementation(() => {
      subscription.next(DEVICE);
      return Promise.resolve(DEVICE);
    });
    unsubscribe.mockImplementation(() => {
      subscription.next(null);
      return Promise.resolve();
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    Reflect.deleteProperty(navigator, 'standalone');
  });

  describe('When a device is looked at', () => {
    it('Then the notice is off until it is asked for, and proposed at half past seven', () => {
      expect.assertions(2);

      const notice = open();

      expect(notice.state()).toBe('off');
      expect(notice.time()).toBe('07:30');
    });

    it('Then one asked for on an earlier visit is on, at its time', () => {
      expect.assertions(2);
      keepNotice('06:45');
      subscription.next(DEVICE);

      const notice = open();

      expect(notice.state()).toBe('on');
      expect(notice.time()).toBe('06:45');
    });

    it('Then one asked for at an address the browser has changed since is off, at the same time', () => {
      expect.assertions(2);
      keepNotice('06:45', 'https://push.example/before');
      subscription.next(DEVICE);

      const notice = open();

      expect(notice.state()).toBe('off');
      expect(notice.time()).toBe('06:45');
    });

    it('Then a browser without notices says so', () => {
      expect.assertions(1);

      expect(open(false).state()).toBe('unsupported');
    });

    it.each([
      [false, 'install'],
      [true, 'unsupported'],
    ])('Then on an iPhone (installed: %s) without them it says %s', (standalone, state) => {
      expect.assertions(1);
      vi.unstubAllGlobals();
      Object.defineProperty(navigator, 'standalone', { value: standalone, configurable: true });

      expect(open().state()).toBe(state);
    });

    it('Then notices the person has blocked are said to be', () => {
      expect.assertions(1);
      vi.stubGlobal('Notification', { permission: 'denied' });

      expect(open().state()).toBe('blocked');
    });

    it('Then a browser that cannot say its address has none', () => {
      expect.assertions(1);
      keepNotice('06:45');

      expect(
        open(
          true,
          throwError(() => new Error('No push here')),
        ).state(),
      ).toBe('off');
    });
  });

  describe('When the settings open', () => {
    it('Then notices allowed again in the settings of the phone are no longer said to be blocked', async () => {
      expect.assertions(2);
      vi.stubGlobal('Notification', { permission: 'denied' });
      const notice = open(true);

      expect(notice.state()).toBe('blocked');

      vi.stubGlobal('Notification', { permission: 'granted' });
      const ready = notice.prepare();
      await answer({ publicKey: 'key' });
      await ready;

      expect(notice.state()).toBe('off');
    });

    it('Then the key is asked for once, so the browser can put its question right after the tap', async () => {
      expect.assertions(4);
      const notice = open();

      const ready = notice.prepare();

      await expect(answer({ publicKey: 'key' })).resolves.toEqual(['GET', '/api/notices/key', null]);
      await ready;
      await notice.prepare();

      expect(http.match(() => true)).toEqual([]);

      const asked = notice.ask('07:00');

      // Already asked to the browser, with nothing to wait for before.
      expect(requestPermission).toHaveBeenCalledOnce();

      await answer(null);
      await asked;

      expect(requestSubscription).toHaveBeenCalledExactlyOnceWith({ serverPublicKey: 'key' });
    });

    it('Then a key that does not arrive is no trouble until the notice is asked for', async () => {
      expect.assertions(1);
      const notice = open();

      const ready = notice.prepare();
      await settle();
      http.expectOne('/api/notices/key').error(new ProgressEvent('error'));

      await expect(ready).resolves.toBeUndefined();
    });

    it('Then a device without notices asks for nothing', async () => {
      expect.assertions(1);

      await open(false).prepare();

      expect(http.match(() => true)).toEqual([]);
    });
  });

  describe('When the notice is asked for', () => {
    it('Then the api gets the address of the device and the time, and the browser keeps the time', async () => {
      expect.assertions(5);
      const notice = open();

      const asked = notice.ask('07:00');
      await answer({ publicKey: 'key' });

      await expect(answer(null)).resolves.toEqual([
        'PUT',
        '/api/notices',
        { endpoint: DEVICE.endpoint, p256dh: 'half', auth: 'secret', time: '07:00' },
      ]);
      await expect(asked).resolves.toBeUndefined();
      expect(notice.state()).toBe('on');
      expect(notice.time()).toBe('07:00');
      expect(JSON.parse(localStorage.getItem(CONSTANTS.NOTICE_STORAGE_KEY) ?? '')).toEqual({
        endpoint: DEVICE.endpoint,
        time: '07:00',
      });
    });

    it.each([
      ['denied', 'blocked'],
      ['default', 'off'],
    ] as const)('Then an answer that is not a yes (%s) is not a failure', async (permission, state) => {
      expect.assertions(3);
      const notice = open();
      requestPermission.mockResolvedValue(permission);

      const asked = notice.ask('07:00');
      await answer({ publicKey: 'key' });

      await expect(asked).resolves.toBeUndefined();
      expect(notice.state()).toBe(state);
      expect(requestSubscription).not.toHaveBeenCalled();
    });

    it('Then who asked knows when the browser gets no address', async () => {
      expect.assertions(2);
      const notice = open();
      requestSubscription.mockRejectedValue(new DOMException('No push service', 'AbortError'));

      const asked = notice.ask('07:00');
      await answer({ publicKey: 'key' });

      await expect(asked).resolves.toBe('no-address');
      expect(notice.state()).toBe('off');
    });

    it('Then a browser that never says anything is not waited for longer than a request', async () => {
      expect.assertions(2);
      const notice = open();
      const ready = notice.prepare();
      await answer({ publicKey: 'key' });
      await ready;
      requestSubscription.mockReturnValue(new Promise(() => undefined));
      vi.useFakeTimers();
      const ended = vi.fn();

      void notice.ask('07:00').then(ended);
      await vi.advanceTimersByTimeAsync(CONSTANTS.REQUEST_TIMEOUT_MS - 1);

      expect(ended).not.toHaveBeenCalled();

      await vi.advanceTimersByTimeAsync(1);

      expect(ended).toHaveBeenCalledExactlyOnceWith('no-address');
    });

    it('Then who asked knows when the api did not get it', async () => {
      expect.assertions(2);
      const notice = open();

      const asked = notice.ask('07:00');
      await settle();
      http.expectOne('/api/notices/key').error(new ProgressEvent('error'));

      await expect(asked).resolves.toBe('offline');
      expect(notice.state()).toBe('off');
    });

    it('Then an address without its keys goes as it is: the api says what is wrong with it', async () => {
      expect.assertions(1);
      const notice = open();
      requestSubscription.mockResolvedValue({ ...DEVICE, toJSON: () => ({}) });

      const asked = notice.ask('07:00');
      await answer({ publicKey: 'key' });

      await expect(answer(null)).resolves.toContainEqual({ endpoint: '', p256dh: '', auth: '', time: '07:00' });

      await asked;
    });
  });

  describe('When the notice is stopped', () => {
    beforeEach(() => {
      keepNotice('07:00');
      subscription.next(DEVICE);
    });

    it('Then the browser forgets it, and the api too', async () => {
      expect.assertions(4);
      const notice = open();

      const stopped = notice.stop();

      await expect(answer(null)).resolves.toEqual(['POST', '/api/notices/stop', { endpoint: DEVICE.endpoint }]);
      await stopped;

      expect(unsubscribe).toHaveBeenCalledOnce();
      expect(notice.state()).toBe('off');
      expect(localStorage.getItem(CONSTANTS.NOTICE_STORAGE_KEY)).toBeNull();
    });

    it('Then it is off even when the api does not hear of it', async () => {
      expect.assertions(2);
      const notice = open();

      const stopped = notice.stop();
      await settle();
      http.expectOne('/api/notices/stop').error(new ProgressEvent('error'));

      await expect(stopped).resolves.toBeUndefined();
      expect(notice.state()).toBe('off');
    });

    it('Then a device the browser has already forgotten tells nobody', async () => {
      expect.assertions(2);
      subscription.next(null);
      const notice = open();

      await notice.stop();

      expect(unsubscribe).not.toHaveBeenCalled();
      expect(localStorage.getItem(CONSTANTS.NOTICE_STORAGE_KEY)).toBeNull();
    });
  });

  it('Then a browser that refuses its storage has the notice until the app closes', async () => {
    expect.assertions(3);
    const refuse = (): never => {
      throw new DOMException('Denied', 'SecurityError');
    };
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(refuse);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(refuse);
    const notice = open();

    expect(notice.state()).toBe('off');

    const asked = notice.ask('07:00');
    await answer({ publicKey: 'key' });
    await answer(null);

    await expect(asked).resolves.toBeUndefined();
    expect(notice.state()).toBe('on');
  });

  it('Then a page without a window, or without notices, can still say so', () => {
    expect.assertions(1);
    vi.unstubAllGlobals();

    expect(open().state()).toBe('unsupported');
  });
});
