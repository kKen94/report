import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, type TestRequest, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CONSTANTS } from '@constants';
import { errorInterceptor } from '@interceptors';
import { ReportService, StoryService } from '@services';
import { BRIDGE } from '../mocks/news.mock';

describe('Given the stories that are not in the report', () => {
  let http: HttpTestingController;
  let service: StoryService;

  /** Lets the service follow what just happened: it does it a moment later. */
  const settle = async (): Promise<void> => {
    TestBed.tick();
    await new Promise(resolve => setTimeout(resolve));
  };

  /**
   * @returns the one request there is.
   */
  const askedNow = async (): Promise<TestRequest> => {
    await settle();
    return http.expectOne(() => true);
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(StoryService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it.each([
    ['a day', '2026-12-27', '/api/news/2026-12-27'],
    ['the saved ones', CONSTANTS.NEWS.SAVED, '/api/stories/saved'],
  ])(
    'Then the ones of %s are asked for when they are opened, with their moments as numbers',
    async (_case, name, url) => {
      expect.assertions(3);

      service.open(name);
      const asked = await askedNow();

      expect([asked.request.method, asked.request.url, asked.request.timeout]).toEqual([
        'GET',
        url,
        CONSTANTS.REQUEST_TIMEOUT_MS,
      ]);
      expect(service.list()).toMatchObject({ answered: false, loading: true });

      asked.flush({ stories: [BRIDGE] });
      await settle();

      expect(service.list()).toEqual({
        value: [{ ...BRIDGE, publishedAt: Date.parse(BRIDGE.publishedAt!) }],
        answered: true,
        loading: false,
        problem: undefined,
      });
    },
  );

  it.each([
    ['the api has heard of it', true],
    ['it did not get through', false],
  ])('Then after one is saved, they are asked for once %s', async (_case, isHeard) => {
    expect.assertions(2);
    TestBed.inject(ReportService).setSaved(BRIDGE.id, true);
    service.open(CONSTANTS.NEWS.SAVED);

    const tick = await askedNow();

    expect(tick.request.url).toBe(`/api/stories/${BRIDGE.id}`);

    if (isHeard) tick.flush({ savedStories: [BRIDGE.id] });
    else tick.error(new ProgressEvent('error'));

    await expect(askedNow().then(({ request }) => request.url)).resolves.toBe('/api/stories/saved');
  });

  it('Then why they did not arrive is known', async () => {
    expect.assertions(1);

    service.open('2026-12-27');
    (await askedNow()).error(new ProgressEvent('error'));
    await settle();

    expect(service.list()).toEqual({ value: undefined, answered: false, loading: false, problem: 'offline' });
  });
});
