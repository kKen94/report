import { ViewportScroller } from '@angular/common';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type Event, NavigationEnd, Router, Scroll } from '@angular/router';
import { Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CONSTANTS } from '@constants';
import { RESTART, scrollBackOnceDrawn } from '@helpers';
import type { Restart } from '@models';

describe('Given a page the person comes back to', () => {
  const arrived = new NavigationEnd(1, '/agenda', '/agenda');
  const scrollToPosition = vi.fn<ViewportScroller['scrollToPosition']>();
  const setOffset = vi.fn<ViewportScroller['setOffset']>();
  let events: Subject<Event>;

  /**
   * Opens the app.
   *
   * @param restart - what it wrote down before it started again by itself; nothing when somebody opens it.
   */
  const open = (restart?: Restart): void => {
    events = new Subject();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        { provide: Router, useValue: { events } },
        { provide: ViewportScroller, useValue: { scrollToPosition, setOffset } },
        { provide: RESTART, useValue: restart },
      ],
    });
    TestBed.runInInjectionContext(scrollBackOnceDrawn);
  };

  beforeEach(() => {
    open();
  });

  it('Then a part of a page an address names stops under the header', () => {
    expect.assertions(1);

    expect(setOffset).toHaveBeenCalledExactlyOnceWith([0, CONSTANTS.HEADER_SPACE_PX]);
  });

  it('Then it goes to the point where it was left once it is drawn, and not before', () => {
    expect.assertions(2);

    events.next(new Scroll(arrived, [0, 640], null));

    expect(scrollToPosition).not.toHaveBeenCalled();

    TestBed.tick();

    expect(scrollToPosition).toHaveBeenCalledExactlyOnceWith([0, 640]);
  });

  it('Then a page opened for the first time, and any other event, moves nothing', () => {
    expect.assertions(1);

    events.next(arrived);
    events.next(new Scroll(arrived, null, null));
    TestBed.tick();

    expect(scrollToPosition).not.toHaveBeenCalled();
  });

  it('Then an app that started again by itself is at the same height, on its first page alone', () => {
    expect.assertions(2);
    open({ release: 'a1b2c3d', top: 640 });

    events.next(new Scroll(arrived, null, null));
    TestBed.tick();

    expect(scrollToPosition).toHaveBeenCalledExactlyOnceWith([0, 640]);

    events.next(new Scroll(arrived, null, null));
    TestBed.tick();

    expect(scrollToPosition).toHaveBeenCalledTimes(1);
  });
});
