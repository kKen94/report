import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, type TestRequest, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { CLOCK } from '@helpers';
import { errorInterceptor } from '@interceptors';
import type { ReportAnswer } from '@models';
import { ReportService } from '@services';
import { APP_ROUTES } from '../../app/app.routes';
import { atHourOf } from './sample-report';
import { enableScrolling } from './scrolling';

/** A page of the app, open in a spec. */
export interface OpenPage {
  /** The api, as the spec answers for it. */
  http: HttpTestingController;
  /** Reads the page's element: another page opens in another one. */
  element: () => HTMLElement;
  /** Lets the page follow what just happened, such as an answer: it does it a moment later. */
  settle: () => Promise<void>;
  /** Asks for the report, as the shell does, and answers with this one. */
  give: (answer: ReportAnswer) => Promise<void>;
  /** Asks for the report, and the network loses the request. */
  lose: () => Promise<void>;
}

/**
 * Opens a page of the app by its address.
 *
 * @param url - the address.
 * @param hour - the hour it is, of the Monday of the sample report.
 * @returns the page, which waits for the report.
 */
export async function openPage(url: string, hour = 10): Promise<OpenPage> {
  enableScrolling();
  TestBed.configureTestingModule({
    providers: [
      provideZonelessChangeDetection(),
      provideRouter(APP_ROUTES),
      provideHttpClient(withInterceptors([errorInterceptor])),
      provideHttpClientTesting(),
      { provide: CLOCK, useValue: (): Date => new Date(atHourOf(hour)) },
    ],
  });
  const harness = await RouterTestingHarness.create(url);
  const http = TestBed.inject(HttpTestingController);
  const settle = async (): Promise<void> => {
    harness.detectChanges();
    await new Promise(resolve => setTimeout(resolve));
    harness.detectChanges();
  };
  const ask = async (): Promise<TestRequest> => {
    TestBed.inject(ReportService).refresh();
    await settle();
    return http.expectOne('/api/report');
  };
  return {
    http,
    element: (): HTMLElement => harness.routeNativeElement as HTMLElement,
    settle,
    give: async (answer): Promise<void> => {
      (await ask()).flush(answer);
      await settle();
    },
    lose: async (): Promise<void> => {
      (await ask()).error(new ProgressEvent('error'));
      await settle();
    },
  };
}
