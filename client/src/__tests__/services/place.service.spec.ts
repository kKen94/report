import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CONSTANTS } from '@constants';
import { CLOCK } from '@helpers';
import type { LoadProblem, Place, Position } from '@models';
import { ClockService, PlaceService, ReportService } from '@services';
import { TOKYO } from '../mocks/place.mock';
import { FOUND, POSITION } from '../mocks/position.mock';
import { type AskedPosition, disableGeolocation, enableGeolocation, refusePosition } from '../support/geolocation';
import { writeFromAnotherTab } from '../support/other-tab';
import { atHourOf } from '../support/sample-report';

describe('Given where the report is', () => {
  let asked: AskedPosition;
  let now: number;
  const minute = signal(0);
  const follow = vi.fn<(position: Position) => Promise<LoadProblem | undefined>>();
  const choosePlace = vi.fn<(place: Place) => Promise<LoadProblem | undefined>>();

  /**
   * Opens the app on a device.
   *
   * @returns the service.
   */
  const open = (): PlaceService => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        { provide: CLOCK, useValue: (): Date => new Date(now) },
        { provide: ClockService, useValue: { now: minute } },
        { provide: ReportService, useValue: { follow, choosePlace } },
      ],
    });
    return TestBed.inject(PlaceService);
  };

  const settle = async (): Promise<void> => {
    TestBed.tick();
    await new Promise(resolve => setTimeout(resolve));
  };

  /**
   * Lets some time go by.
   *
   * @param ms - how long, in milliseconds.
   */
  const wait = async (ms: number): Promise<void> => {
    now += ms;
    minute.set(now);
    await settle();
  };

  /** @returns whether the browser keeps that this device is followed. */
  const isKept = (): boolean => localStorage.getItem(CONSTANTS.FOLLOW_STORAGE_KEY) !== null;

  beforeEach(() => {
    localStorage.clear();
    now = atHourOf(10);
    minute.set(now);
    asked = enableGeolocation();
    follow.mockResolvedValue(undefined);
    choosePlace.mockResolvedValue(undefined);
  });

  afterEach(() => {
    disableGeolocation();
  });

  it('Then a device is not followed until the person says so, and is not asked where it is', async () => {
    expect.assertions(4);
    const service = open();

    service.keepUp();
    await settle();

    expect(service.canFollow).toBe(true);
    expect(service.isFollowed()).toBe(false);
    expect(service.isBlocked()).toBe(false);
    expect(asked).not.toHaveBeenCalled();
  });

  it.each([
    ['has no way to know it', (): boolean => Reflect.deleteProperty(navigator, 'geolocation')],
    ['has a connection that others can read', (): boolean => Reflect.deleteProperty(window, 'isSecureContext')],
  ])('Then one that %s cannot be followed', async (_case, take) => {
    expect.assertions(3);
    take();
    const service = open();

    expect(service.canFollow).toBe(false);
    await expect(service.follow()).resolves.toBe('not-found');
    expect(service.isFollowed()).toBe(false);
  });

  describe('When the person has it followed', () => {
    it('Then the report goes where it is, and the browser keeps that it does', async () => {
      expect.assertions(4);
      const service = open();

      await expect(service.follow()).resolves.toBeUndefined();
      expect(follow).toHaveBeenCalledExactlyOnceWith(POSITION);
      expect(service.isFollowed()).toBe(true);
      expect(isKept()).toBe(true);
    });

    it.each<[string, () => void, string, boolean]>([
      ['the person says no to the browser', (): void => refusePosition(asked, 1), 'blocked', true],
      ['the device does not know', (): void => refusePosition(asked, 2), 'not-found', false],
      ['the api does not answer', (): void => void follow.mockResolvedValue('offline'), 'offline', false],
    ])('Then it is not when %s, and says why', async (_case, prepare, problem, isBlocked) => {
      expect.assertions(4);
      prepare();
      const service = open();

      await expect(service.follow()).resolves.toBe(problem);
      expect(service.isFollowed()).toBe(false);
      expect(isKept()).toBe(false);
      expect(service.isBlocked()).toBe(isBlocked);
    });

    it('Then one that was followed already goes on being, unless the person has changed their mind', async () => {
      expect.assertions(4);
      const service = open();
      await service.follow();

      refusePosition(asked, 3);

      await expect(service.follow()).resolves.toBe('not-found');
      expect(service.isFollowed()).toBe(true);

      refusePosition(asked, 1);
      await service.follow();

      expect(service.isFollowed()).toBe(false);
      expect(isKept()).toBe(false);
    });

    it('Then a yes after a no is a yes', async () => {
      expect.assertions(2);
      const service = open();
      refusePosition(asked, 1);
      await service.follow();
      asked.mockImplementation(found => found(FOUND as GeolocationPosition));

      await expect(service.follow()).resolves.toBeUndefined();
      expect(service.isBlocked()).toBe(false);
    });
  });

  describe('When the app is open on a device that is followed', () => {
    let service: PlaceService;

    /** Opens it, as somebody who had it followed on an earlier day. */
    const openAgain = async (): Promise<void> => {
      localStorage.setItem(CONSTANTS.FOLLOW_STORAGE_KEY, 'on');
      service = open();
      service.keepUp();
      await settle();
    };

    it('Then it says where it is at once, and again after a while', async () => {
      expect.assertions(3);
      await openAgain();

      expect(follow).toHaveBeenCalledExactlyOnceWith(POSITION);

      await wait(CONSTANTS.POSITION.AGAIN_MS - CONSTANTS.MINUTE_MS);

      expect(follow).toHaveBeenCalledOnce();

      await wait(CONSTANTS.MINUTE_MS);

      expect(follow).toHaveBeenCalledTimes(2);
    });

    it('Then what did not get through goes again a minute later', async () => {
      expect.assertions(2);
      follow.mockResolvedValueOnce('offline');
      await openAgain();

      await wait(CONSTANTS.MINUTE_MS);

      expect(follow).toHaveBeenCalledTimes(2);
      expect(service.isFollowed()).toBe(true);
    });

    it('Then a hidden app says nothing, and does as soon as it is back', async () => {
      expect.assertions(2);
      const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
      await openAgain();

      expect(asked).not.toHaveBeenCalled();

      hidden.mockReturnValue(false);
      await wait(CONSTANTS.MINUTE_MS);

      expect(follow).toHaveBeenCalledOnce();
    });

    it('Then the person has one question at a time to answer', async () => {
      expect.assertions(2);
      let answer: PositionCallback | undefined;
      asked.mockImplementation(found => {
        answer = found;
      });
      await openAgain();
      await wait(CONSTANTS.MINUTE_MS);

      expect(asked).toHaveBeenCalledOnce();

      answer?.(FOUND as GeolocationPosition);
      await settle();

      expect(follow).toHaveBeenCalledOnce();
    });

    it('Then who refuses is not asked again, and can know why it stays where it is', async () => {
      expect.assertions(4);
      refusePosition(asked, 1);
      await openAgain();

      expect([service.isFollowed(), service.isBlocked(), isKept()]).toEqual([false, true, false]);

      await wait(CONSTANTS.HOUR_MS);

      expect(asked).toHaveBeenCalledOnce();

      await service.choose(TOKYO);

      expect(choosePlace).toHaveBeenCalledExactlyOnceWith(TOKYO);
      expect(service.isBlocked()).toBe(false);
    });

    it('Then a place chosen while it looks for itself is where the report stays', async () => {
      expect.assertions(4);
      let answer: PositionCallback | undefined;
      asked.mockImplementation(found => {
        answer = found;
      });
      await openAgain();

      await expect(service.choose(TOKYO)).resolves.toBeUndefined();
      answer?.(FOUND as GeolocationPosition);
      await settle();

      expect(follow).not.toHaveBeenCalled();
      expect(service.isFollowed()).toBe(false);
      expect(isKept()).toBe(false);
    });

    it('Then it goes on when the place chosen did not get through', async () => {
      expect.assertions(3);
      choosePlace.mockResolvedValue('offline');
      await openAgain();

      await expect(service.choose(TOKYO)).resolves.toBe('offline');
      expect(service.isFollowed()).toBe(true);
      expect(isKept()).toBe(true);
    });

    it('Then what is said in another tab holds here too', async () => {
      expect.assertions(2);
      await openAgain();

      writeFromAnotherTab(CONSTANTS.FOLLOW_STORAGE_KEY, null);

      expect(service.isFollowed()).toBe(false);

      writeFromAnotherTab(CONSTANTS.FOLLOW_STORAGE_KEY, 'on');

      expect(service.isFollowed()).toBe(true);
    });
  });

  it('Then where the browser refuses its storage it holds until the app closes', async () => {
    expect.assertions(2);
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Denied', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Full', 'QuotaExceededError');
    });
    const service = open();

    expect(service.isFollowed()).toBe(false);

    await service.follow();

    expect(service.isFollowed()).toBe(true);
  });
});
