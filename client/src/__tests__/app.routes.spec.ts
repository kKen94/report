import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { CONSTANTS } from '@constants';
import { APP_ROUTES } from '../app/app.routes';
import { textOf } from './support/render';

describe('Given the pages of the app', () => {
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideRouter(APP_ROUTES),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    harness = await RouterTestingHarness.create();
  });

  it.each([...CONSTANTS.NAV_LINKS, ...CONSTANTS.SIDE_LINKS])('Then $path opens its page, titled $label', async link => {
    expect.assertions(3);
    const { path, label } = link;

    await harness.navigateByUrl(path);

    expect(TestBed.inject(Router).url).toBe(path);
    expect(textOf(harness.routeNativeElement?.querySelector('h1'))).toBe(label);
    expect(document.title).toBe(`${label} · report`);
  });

  it.each([['/'], ['/no-such-page'], ['/agenda/a/b']])('Then %s opens Oggi', async url => {
    expect.assertions(1);

    await harness.navigateByUrl(url);

    expect(TestBed.inject(Router).url).toBe('/oggi');
  });
});
