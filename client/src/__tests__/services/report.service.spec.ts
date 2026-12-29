import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CONSTANTS } from '@constants';
import { CLOCK } from '@helpers';
import { errorInterceptor } from '@interceptors';
import type { LoadProblem, ReportAnswer } from '@models';
import { ClockService, ReportService } from '@services';
import { BOOTS, LAMP } from '../mocks/parcel.mock';
import { TOKYO } from '../mocks/place.mock';
import { HERE, POSITION } from '../mocks/position.mock';
import { DEADLINES_ANSWER } from '../mocks/report.mock';
import { writeFromAnotherTab } from '../support/other-tab';
import { atHourOf, isoAt } from '../support/sample-report';

/**
 * @param ticks - which deadlines are done, in order.
 * @returns the list of the deadlines, as the api answers with it.
 */
function listOf(...ticks: boolean[]): Pick<ReportAnswer, 'deadlines'> {
  return {
    deadlines: DEADLINES_ANSWER.deadlines.map((deadline, index) => ({ ...deadline, done: ticks[index] ?? false })),
  };
}

describe('Given the report service', () => {
  let http: HttpTestingController;
  let service: ReportService;
  let now: number;
  const minute = signal(0);

  /** Opens the app, as if for the first time: nothing is left of it but what the browser kept. */
  const openApp = (): void => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: CLOCK, useValue: (): Date => new Date(now) },
        { provide: ClockService, useValue: { now: minute } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(ReportService);
  };

  /** Lets the service follow what just happened: it does it a moment later. */
  const settle = async (): Promise<void> => {
    TestBed.tick();
    await new Promise(resolve => setTimeout(resolve));
  };

  /**
   * Answers the one request there is.
   *
   * @param body - the answer.
   * @returns what was asked: the method, the address and the body.
   */
  const answer = async (body: object): Promise<unknown[]> => {
    await settle();
    const asked = http.expectOne(() => true);
    asked.flush(body);
    await settle();
    return [asked.request.method, asked.request.urlWithParams, asked.request.body as unknown];
  };

  /**
   * Refuses the one request there is.
   *
   * @param status - the answer's status; 0 when the network loses the request.
   * @param body - what the answer says; nothing when a proxy gives it, instead of the api.
   */
  const refuse = async (status: number, body: object | null = null): Promise<void> => {
    await settle();
    const asked = http.expectOne(() => true);
    if (status === 0) asked.error(new ProgressEvent('error'));
    else asked.flush(body, { status, statusText: 'Refused' });
    await settle();
  };

  /** @returns how many requests are waiting for an answer, which they never get. */
  const askedNow = async (): Promise<number> => {
    await settle();
    return http.match(() => true).length;
  };

  /** Opens the app, and gives it the report. */
  const openReport = async (): Promise<void> => {
    openApp();
    service.refresh();
    await answer(DEADLINES_ANSWER);
  };

  const ticks = (): boolean[] | undefined => service.report()?.deadlines.map(({ done }) => done);

  beforeEach(() => {
    localStorage.clear();
    now = atHourOf(10);
    minute.set(now);
    openApp();
  });

  describe('When the report is asked for', () => {
    it('Then nothing is known of it until it arrives', async () => {
      expect.assertions(5);

      expect(service.report()).toBeUndefined();

      service.refresh();

      expect(service.loading()).toBe(true);
      await expect(answer(DEADLINES_ANSWER)).resolves.toEqual(['GET', '/api/report', null]);
      expect(service.loading()).toBe(false);
      expect(service.report()).toMatchObject({ writtenAt: atHourOf(10), place: { name: 'Borgo' } });
    });

    it.each<[LoadProblem, number]>([
      ['offline', 0],
      ['signed-out', 401],
      ['failed', 500],
    ])('Then when it does not arrive, it says why (%s), until it does', async (problem, status) => {
      expect.assertions(2);

      service.refresh();
      await refuse(status);

      expect([service.report(), service.loading(), service.problem()]).toEqual([undefined, false, problem]);

      service.refresh();
      await answer(DEADLINES_ANSWER);

      expect([service.report()?.writtenAt, service.problem()]).toEqual([atHourOf(10), undefined]);
    });

    it('Then one the pages could not read leaves the one before', async () => {
      expect.assertions(2);
      await openReport();

      service.refresh();
      await answer({ ...DEADLINES_ANSWER, writtenAt: 'now' });

      expect(service.problem()).toBe('failed');
      expect(service.report()?.writtenAt).toBe(atHourOf(10));
    });

    it('Then it waits a while, and no longer: a signal can be there and not work', async () => {
      expect.assertions(1);

      service.refresh();
      await settle();

      expect(http.expectOne('/api/report').request.timeout).toBe(CONSTANTS.REQUEST_TIMEOUT_MS);
    });

    it('Then it is asked again once, however many times it is wanted while an answer is on its way', async () => {
      expect.assertions(2);

      service.refresh();
      await settle();
      service.refresh();
      service.refresh();
      await answer(DEADLINES_ANSWER);
      await answer({ ...DEADLINES_ANSWER, writtenAt: isoAt(10.5) });

      expect(service.report()?.writtenAt).toBe(atHourOf(10.5));
      expect(service.loading()).toBe(false);
    });
  });

  describe('When the app stays open', () => {
    beforeEach(async () => {
      service.keepFresh();
      await answer(DEADLINES_ANSWER);
    });

    /**
     * @param milliseconds - how long goes by.
     */
    const wait = (milliseconds: number): void => {
      now += milliseconds;
      minute.set(now);
    };

    it('Then the report is asked again when the minute changes, unless it has just been', async () => {
      expect.assertions(2);

      wait(CONSTANTS.RECENT_MS - 1);

      await expect(askedNow()).resolves.toBe(0);

      wait(1);

      await expect(askedNow()).resolves.toBe(1);
    });

    it('Then once an answer has not come it is asked all the same, and the ticks leave with it', async () => {
      expect.assertions(4);
      service.setDone(1, true);
      await refuse(0);

      expect(service.problem()).toBe('offline');

      wait(CONSTANTS.MINUTE_MS);

      await expect(answer(listOf(true))).resolves.toEqual(['PATCH', '/api/deadlines/1', { done: true }]);
      await expect(answer(DEADLINES_ANSWER)).resolves.toEqual(['GET', '/api/report', null]);
      expect(service.problem()).toBeUndefined();
    });

    it('Then who comes back asks for it, however recent it is', async () => {
      expect.assertions(1);

      service.refresh();

      await expect(askedNow()).resolves.toBe(1);
    });

    it('Then nothing is asked for an app nobody looks at', async () => {
      expect.assertions(1);
      vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);

      wait(CONSTANTS.MINUTE_MS);

      await expect(askedNow()).resolves.toBe(0);
    });
  });

  describe('When a deadline is ticked', () => {
    it('Then it shows at once, and the api is told', async () => {
      expect.assertions(4);
      await openReport();

      service.setDone(1, true);

      expect(ticks()).toEqual([true, false]);
      await expect(answer(listOf(true))).resolves.toEqual(['PATCH', '/api/deadlines/1', { done: true }]);
      expect(ticks()).toEqual([true, false]);
      expect(service.loading()).toBe(false);
    });

    it('Then a tick changed while it is on its way goes out again', async () => {
      expect.assertions(3);
      await openReport();
      service.setDone(1, true);
      await settle();

      service.setDone(1, false);
      // The answer knows nothing of what the person did meanwhile.
      await answer(listOf(true));

      expect(ticks()).toEqual([false, false]);
      await expect(answer(listOf(false))).resolves.toEqual(['PATCH', '/api/deadlines/1', { done: false }]);
      expect(ticks()).toEqual([false, false]);
    });

    it.each([400, 404])(
      'Then one the api refuses for good (%i) is dropped, so what comes after can leave',
      async status => {
        expect.assertions(3);
        await openReport();
        service.setDone(1, true);
        service.setDone(2, true);

        await refuse(status, { code: status, name: 'RefusedError', message: 'Refused.' });

        await expect(answer(listOf(false, true))).resolves.toEqual(['PATCH', '/api/deadlines/2', { done: true }]);
        expect(ticks()).toEqual([false, true]);
        expect(service.problem()).toBeUndefined();
      },
    );

    // A 404 without the api's error body is a proxy's, while the api is away.
    it.each([0, 401, 404, 500, 504])(
      'Then without an answer (%i) it stays, and goes out before the next request',
      async status => {
        expect.assertions(5);
        await openReport();
        service.setDone(1, true);

        await refuse(status);

        expect(ticks()).toEqual([true, false]);
        expect(service.problem()).toBeDefined();

        service.refresh();

        await expect(answer(listOf(true))).resolves.toEqual(['PATCH', '/api/deadlines/1', { done: true }]);
        await expect(answer({ ...DEADLINES_ANSWER, ...listOf(true) })).resolves.toEqual(['GET', '/api/report', null]);
        expect(service.problem()).toBeUndefined();
      },
    );

    it('Then the report and the ticks are still there when the app is opened again', async () => {
      expect.assertions(2);
      await openReport();
      service.setDone(2, true);
      await refuse(0);

      openApp();

      expect(ticks()).toEqual([false, true]);

      service.refresh();

      await expect(answer(listOf(false, true))).resolves.toEqual(['PATCH', '/api/deadlines/2', { done: true }]);
    });

    it('Then before the first report the tick is told all the same', async () => {
      expect.assertions(2);

      service.setDone(1, true);

      await expect(answer(listOf(true))).resolves.toEqual(['PATCH', '/api/deadlines/1', { done: true }]);
      expect(service.report()).toBeUndefined();
    });
  });

  describe('When a parcel is said to have arrived', () => {
    const PARCELS_ANSWER = { ...DEADLINES_ANSWER, parcels: [BOOTS, LAMP] };
    const listed = (...arrived: boolean[]): Pick<ReportAnswer, 'parcels'> => ({
      parcels: [BOOTS, LAMP].map((parcel, index) => ({ ...parcel, arrived: arrived[index] ?? false })),
    });
    const arrivals = (): boolean[] | undefined => service.report()?.parcels.map(({ arrived }) => arrived);

    beforeEach(async () => {
      service.refresh();
      await answer(PARCELS_ANSWER);
    });

    it('Then it shows at once, and the api is told', async () => {
      expect.assertions(4);

      service.setArrived(2, true);

      expect(arrivals()).toEqual([false, true]);
      await expect(answer(listed(false, true))).resolves.toEqual(['PATCH', '/api/parcels/2', { arrived: true }]);
      expect(arrivals()).toEqual([false, true]);
      expect(ticks()).toEqual([false, false]);
    });

    it('Then with a deadline of the same number each goes to its own list', async () => {
      expect.assertions(5);
      service.setArrived(1, true);
      await refuse(0);
      service.setDone(1, true);

      await expect(answer(listOf(true))).resolves.toEqual(['PATCH', '/api/deadlines/1', { done: true }]);
      await expect(answer(listed(true))).resolves.toEqual(['PATCH', '/api/parcels/1', { arrived: true }]);
      expect([ticks(), arrivals()]).toEqual([
        [true, false],
        [true, false],
      ]);
      expect(service.problem()).toBeUndefined();
      await expect(askedNow()).resolves.toBe(0);
    });

    it('Then without a network it stays, and is still there when the app is opened again', async () => {
      expect.assertions(3);
      service.setArrived(1, true);
      await refuse(0);

      openApp();

      expect(arrivals()).toEqual([true, false]);

      service.refresh();

      await expect(answer(listed(true))).resolves.toEqual(['PATCH', '/api/parcels/1', { arrived: true }]);
      await expect(answer({ ...PARCELS_ANSWER, ...listed(true) })).resolves.toEqual(['GET', '/api/report', null]);
    });

    it('Then a tick of another tab, closed without a network, shows here and leaves with the ones of this one', async () => {
      expect.assertions(4);
      const kept = JSON.parse(localStorage.getItem(CONSTANTS.REPORT_STORAGE_KEY) ?? '{}') as object;

      writeFromAnotherTab(CONSTANTS.REPORT_STORAGE_KEY, JSON.stringify({ ...kept, arrived: { 2: true } }));

      expect(arrivals()).toEqual([false, true]);

      service.refresh();

      await expect(answer(listed(false, true))).resolves.toEqual(['PATCH', '/api/parcels/2', { arrived: true }]);
      await expect(answer({ ...PARCELS_ANSWER, ...listed(false, true) })).resolves.toEqual([
        'GET',
        '/api/report',
        null,
      ]);
      expect(arrivals()).toEqual([false, true]);
    });

    it('Then one that is not there any more is dropped, so what comes after can leave', async () => {
      expect.assertions(2);
      service.setArrived(1, true);
      service.setArrived(2, true);

      await refuse(404, { code: 404, name: 'NotFoundError', message: 'There is no parcel with the id 1' });

      await expect(answer(listed(false, true))).resolves.toEqual(['PATCH', '/api/parcels/2', { arrived: true }]);
      expect(arrivals()).toEqual([false, true]);
    });
  });

  describe('When a story is saved', () => {
    beforeEach(async () => {
      service.refresh();
      await answer({ ...DEADLINES_ANSWER, savedStories: ['libro'] });
    });

    it('Then it shows at once, and the api is told', async () => {
      expect.assertions(4);

      service.setSaved('film', true);

      expect(service.report()?.savedStories).toEqual(['libro', 'film']);
      await expect(answer({ savedStories: ['film', 'libro'] })).resolves.toEqual([
        'PATCH',
        '/api/stories/film',
        { saved: true },
      ]);
      expect(service.report()?.savedStories).toEqual(['film', 'libro']);
      expect(ticks()).toEqual([false, false]);
    });

    it('Then without a network it stays, and leaves when the app is opened again', async () => {
      expect.assertions(4);
      service.setSaved('libro', false);
      await refuse(0);

      openApp();

      expect(service.report()?.savedStories).toEqual([]);

      service.refresh();

      await expect(answer({ savedStories: [] })).resolves.toEqual(['PATCH', '/api/stories/libro', { saved: false }]);
      await expect(answer({ ...DEADLINES_ANSWER, savedStories: [] })).resolves.toEqual(['GET', '/api/report', null]);
      expect(service.report()?.savedStories).toEqual([]);
    });

    it('Then one that nobody has any more is dropped, so what comes after can leave', async () => {
      expect.assertions(2);
      service.setSaved('vecchia', true);
      service.setSaved('film', true);

      await refuse(404, { code: 404, name: 'NotFoundError', message: 'There is no story with the id vecchia' });

      await expect(answer({ savedStories: ['film', 'libro'] })).resolves.toEqual([
        'PATCH',
        '/api/stories/film',
        { saved: true },
      ]);
      expect(service.report()?.savedStories).toEqual(['film', 'libro']);
    });
  });

  describe('When the person goes somewhere', () => {
    it('Then the places are looked for once the name is written, not at every letter', async () => {
      expect.assertions(3);
      service.searchPlaces('To');
      await settle();
      service.searchPlaces('Toky');
      // Whatever the first one asked would be here first.
      const asked = await vi.waitFor(() => http.expectOne(() => true));

      expect(asked.request.urlWithParams).toBe('/api/places?name=Toky');
      expect(asked.request.timeout).toBe(CONSTANTS.REQUEST_TIMEOUT_MS);

      asked.flush({ places: [TOKYO] });
      await settle();

      expect(service.found().value?.places).toEqual([TOKYO]);
    });

    it('Then the report moves there', async () => {
      expect.assertions(3);

      const moved = service.choosePlace(TOKYO);

      await expect(answer({ ...DEADLINES_ANSWER, place: TOKYO })).resolves.toEqual([
        'PUT',
        '/api/places/current',
        TOKYO,
      ]);
      await expect(moved).resolves.toBeUndefined();
      expect(service.report()?.place?.name).toBe('Tokyo');
    });

    it('Then it goes where their device is, too', async () => {
      expect.assertions(3);

      const moved = service.follow(POSITION);

      await expect(answer({ ...DEADLINES_ANSWER, place: HERE })).resolves.toEqual([
        'PUT',
        '/api/places/here',
        POSITION,
      ]);
      await expect(moved).resolves.toBeUndefined();
      expect(service.report()?.place?.name).toBe('Borgo Alto');
    });

    it('Then who asked knows when it did not get through, and the report stays where it was', async () => {
      expect.assertions(3);
      await openReport();

      const moved = service.choosePlace(TOKYO);
      await refuse(500);

      await expect(moved).resolves.toBe('failed');
      expect(service.report()?.place?.name).toBe('Borgo');
      // Whoever asked says it: the page's own line is for what the app asks by itself.
      expect(service.problem()).toBeUndefined();
    });
  });

  it('Then a browser that refuses its storage shows the report all the same', async () => {
    expect.assertions(2);
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Denied', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Full', 'QuotaExceededError');
    });
    await openReport();

    service.setDone(1, true);

    expect(ticks()).toEqual([true, false]);
    await expect(answer(listOf(true))).resolves.toContain('PATCH');
  });
});
