import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';
import { API_RELEASE } from '@helpers';
import { releaseInterceptor } from '@interceptors';
import { RELEASE } from '../mocks/release.mock';

describe('Given the release interceptor', () => {
  let http: HttpTestingController;

  /** Makes a request, and waits for it to end. */
  const ask = (answer: () => void): Promise<unknown> => {
    const ended = firstValueFrom(TestBed.inject(HttpClient).get('/api/report')).catch((error: unknown) => error);
    answer();
    return ended;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([releaseInterceptor])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  it('Then nobody knows the release of the api before it answers', () => {
    expect.assertions(1);

    expect(TestBed.inject(API_RELEASE)()).toBeNull();
  });

  it('Then an answer tells it, and arrives as it was', async () => {
    expect.assertions(2);

    const body = await ask(() =>
      http.expectOne('/api/report').flush({ days: [] }, { headers: { 'X-Release': RELEASE } }),
    );

    expect(body).toEqual({ days: [] });
    expect(TestBed.inject(API_RELEASE)()).toBe(RELEASE);
  });

  it('Then a refusal tells it too, and is still a refusal', async () => {
    expect.assertions(2);

    const error = await ask(() =>
      http
        .expectOne('/api/report')
        .flush(null, { status: 404, statusText: 'Not Found', headers: { 'X-Release': RELEASE } }),
    );

    expect(error).toMatchObject({ status: 404 });
    expect(TestBed.inject(API_RELEASE)()).toBe(RELEASE);
  });

  it.each([
    ['the page of a login', (): void => http.expectOne('/api/report').flush('<html>', { status: 401, statusText: '' })],
    ['a network that is not there', (): void => http.expectOne('/api/report').error(new ProgressEvent('error'))],
  ])('Then %s leaves what is known as it is', async (_what, answer) => {
    expect.assertions(1);
    TestBed.inject(API_RELEASE).set(RELEASE);

    await ask(answer);

    expect(TestBed.inject(API_RELEASE)()).toBe(RELEASE);
  });
});
