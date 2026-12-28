import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type Event, type Navigation, NavigationEnd, Router, Scroll } from '@angular/router';
import { Subject } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { focusOnceDrawn } from '@helpers';
import { DAY_PAGE, SIDE_PAGE } from '../mocks/page.mock';

/** The parts of a navigation the focus depends on. */
type Step = Pick<Navigation, 'trigger'> & { from?: string };

describe('Given the focus of the page', () => {
  const page = document.createElement('div');
  let events: Subject<Event>;
  let step: Step;

  /**
   * Lets a page open, and draws it.
   *
   * @param next - how it was opened, and from which one; from none when it is the first.
   * @param drawn - what it has in it.
   * @param anchor - the part of it the address names.
   */
  const open = (next: Step, drawn: string, anchor: string | null = null): void => {
    step = next;
    page.innerHTML = drawn;
    events.next(new NavigationEnd(1, '/oggi', '/oggi'));
    events.next(new Scroll(new NavigationEnd(1, '/oggi', '/oggi'), null, anchor));
    TestBed.tick();
  };

  /**
   * @returns what has the focus, in a word: its name, or its text.
   */
  const focused = (): string => document.activeElement?.textContent.trim() ?? '';

  beforeEach(() => {
    document.body.append(page);
    events = new Subject();
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        {
          provide: Router,
          useValue: {
            events,
            lastSuccessfulNavigation: (): unknown => ({
              trigger: step.trigger,
              previousNavigation: step.from === undefined ? null : { finalUrl: step.from },
            }),
          },
        },
      ],
    });
    TestBed.runInInjectionContext(focusOnceDrawn);
  });

  afterEach(() => {
    page.remove();
  });

  it('Then the first page takes it from nobody', () => {
    expect.assertions(1);

    open({ trigger: 'imperative' }, DAY_PAGE);

    expect(document.activeElement).toBe(document.body);
  });

  it('Then a page that opens has it on its title', () => {
    expect.assertions(1);

    open({ trigger: 'imperative', from: '/oggi' }, SIDE_PAGE);

    expect(focused()).toBe('Casa');
  });

  it.each([
    ['/oggi/casa', 'Casa'],
    ['/agenda#scadenze', 'Scadenze'],
    ['/oggi/viaggi', 'Oggi'],
  ])('Then a step back from %s has it on the tile that opened it, or on the title without one', (from, name) => {
    expect.assertions(2);

    open({ trigger: 'popstate', from }, DAY_PAGE);

    expect(focused()).toBe(name);
    expect(document.activeElement?.tagName).toBe(from === '/oggi/viaggi' ? 'H1' : 'A');
  });

  it('Then a link that is still there keeps it, and so does a part of the page an address names', () => {
    expect.assertions(2);
    const link = document.createElement('button');
    document.body.append(link);
    link.focus();

    open({ trigger: 'imperative', from: '/oggi' }, SIDE_PAGE);

    expect(document.activeElement).toBe(link);

    link.remove();
    open({ trigger: 'imperative', from: '/oggi' }, SIDE_PAGE, 'scadenze');

    expect(document.activeElement).toBe(document.body);
  });
});
