import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CONSTANTS } from '@constants';
import { errorInterceptor } from '@interceptors';
import { ReleaseService, ReportService } from '@services';
import { AppComponent } from '../../app/app.component';
import { APP_ROUTES } from '../../app/app.routes';
import { enableDialogs } from '../support/dialogs';
import { disableGeolocation, enableGeolocation } from '../support/geolocation';
import { find, textOf } from '../support/render';

/**
 * Renders the shell and opens a page.
 *
 * @param url - the page to open.
 * @returns the shell's element.
 */
async function renderAt(url: string): Promise<HTMLElement> {
  TestBed.configureTestingModule({
    providers: [
      provideZonelessChangeDetection(),
      provideRouter(APP_ROUTES),
      provideHttpClient(withInterceptors([errorInterceptor])),
      provideHttpClientTesting(),
      provideServiceWorker('service-worker.js', { enabled: false }),
    ],
  });
  const fixture = TestBed.createComponent(AppComponent);
  await TestBed.inject(Router).navigateByUrl(url);
  await new Promise(resolve => setTimeout(resolve));
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

/**
 * Reads the links of a navigation bar.
 *
 * @param nav - the bar.
 * @returns each link's text, with its `aria-current`.
 */
function linksOf(nav: Element | null): [string, string | null][] {
  return [...(nav?.querySelectorAll('a') ?? [])].map(link => [
    link.textContent.trim(),
    link.getAttribute('aria-current'),
  ]);
}

describe('Given the shell', () => {
  afterEach(() => {
    localStorage.clear();
    disableGeolocation();
  });

  it('Then the header and the bar at the bottom list the sections, and mark the page open', async () => {
    expect.assertions(2);

    const element = await renderAt('/agenda');
    const expected = [
      ['Oggi', null],
      ['Meteo', null],
      ['Agenda', 'page'],
      ['Notizie', null],
      ['Soldi', null],
    ];

    expect(linksOf(element.querySelector('header nav'))).toEqual(expected);
    expect(linksOf(element.querySelector('report-tab-bar nav'))).toEqual(expected);
  });

  it('Then on a phone the header has the name of the page, whatever part of it is open', async () => {
    expect.assertions(1);

    const element = await renderAt('/agenda#scadenze');

    expect(textOf(find(element, 'header p'))).toBe('Agenda');
  });

  it('Then a page that a tile opens has its own name there, with the way back, and its section stays marked', async () => {
    expect.assertions(3);

    const element = await renderAt('/oggi/viaggi');
    const back = find(element, 'header [data-automation=back]');

    expect(textOf(find(element, 'header p'))).toBe('Viaggi');
    expect([back.getAttribute('href'), back.getAttribute('aria-label')]).toEqual(['/oggi', 'Torna a Oggi']);
    expect(linksOf(element.querySelector('report-tab-bar nav'))).toEqual([
      ['Oggi', 'page'],
      ['Meteo', null],
      ['Agenda', null],
      ['Notizie', null],
      ['Soldi', null],
    ]);
  });

  it('Then a section has no way back', async () => {
    expect.assertions(1);

    expect((await renderAt('/oggi')).querySelector('header [data-automation=back]')).toBeNull();
  });

  it('Then the brand leads to Oggi, and says so', async () => {
    expect.assertions(2);

    const brand = find(await renderAt('/agenda'), 'header > div > a');

    expect(brand.getAttribute('href')).toBe('/oggi');
    expect(brand.getAttribute('aria-label')).toBe('report, vai a Oggi');
  });

  it('Then the page opens inside <main>, and the report is asked for', async () => {
    expect.assertions(2);

    const element = await renderAt('/oggi');

    expect(textOf(element.querySelector('main h1'))).toBe('Oggi');
    expect(TestBed.inject(HttpTestingController).match('/api/report')).toHaveLength(1);
  });

  it.each([
    ['the person', document, 'visibilitychange', 1],
    ['the network', window, 'online', 0],
  ])('Then as soon as %s comes back the report is brought up to date', async (_who, target, event, returns) => {
    expect.assertions(2);
    await renderAt('/oggi');
    const comeBack = vi.spyOn(TestBed.inject(ReleaseService), 'comeBack').mockReturnValue();
    const refresh = vi.spyOn(TestBed.inject(ReportService), 'refresh').mockReturnValue();

    target.dispatchEvent(new Event(event));

    expect(refresh).toHaveBeenCalledExactlyOnceWith();
    expect(comeBack).toHaveBeenCalledTimes(returns);
  });

  it('Then a device that is followed says where it is', async () => {
    expect.assertions(1);
    const asked = enableGeolocation();
    localStorage.setItem(CONSTANTS.FOLLOW_STORAGE_KEY, 'on');

    await renderAt('/oggi');

    expect(asked).toHaveBeenCalledOnce();
  });

  it('Then the settings open from any page', async () => {
    expect.assertions(2);
    enableDialogs();
    const element = await renderAt('/agenda');
    const sheet = find(element, 'dialog') as HTMLDialogElement;

    expect(sheet.open).toBe(false);

    find(element, '[data-automation=open-settings]').click();
    TestBed.tick();

    expect(sheet.open).toBe(true);
  });
});
