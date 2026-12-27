import { DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { backFromServer, fromServer } from '@helpers';

describe('Given a page to ask to the server, for its login', () => {
  afterEach(() => {
    history.replaceState(null, '', '/');
  });

  it.each([
    [undefined, '/?ngsw-bypass'],
    ['/agenda', '/agenda?ngsw-bypass'],
    ['/agenda#scadenze', '/agenda?ngsw-bypass'],
    ['/agenda?first=page#scadenze', '/agenda?first=page&ngsw-bypass'],
  ])('Then the service worker leaves %s alone', (url, address) => {
    expect.assertions(1);

    expect(fromServer(url)).toBe(address);
  });

  it.each([
    ['/agenda?ngsw-bypass', '/agenda'],
    ['/agenda?first=page&ngsw-bypass=#scadenze', '/agenda?first=page#scadenze'],
    ['/agenda?first=page', '/agenda?first=page'],
  ])('Then the login that comes back to %s leaves the page at %s', (from, to) => {
    expect.assertions(2);
    history.replaceState({ kept: true }, '', from);

    TestBed.runInInjectionContext(backFromServer);

    expect(TestBed.inject(DOCUMENT).location.href.replace(location.origin, '')).toBe(to);
    expect(history.state).toEqual({ kept: true });
  });
});
