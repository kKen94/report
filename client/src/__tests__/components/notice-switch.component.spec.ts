import { computed, signal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CONSTANTS } from '@constants';
import type { NoticeProblem, NoticeState, NoticeWishes } from '@models';
import { NoticeService } from '@services';
import { NoticeSwitchComponent } from '../../app/components/utils/notice-switch/notice-switch.component';
import { find, render, textOf } from '../support/render';

describe('Given the switches of the notices', () => {
  const state = signal<NoticeState>('ready');
  const wishes = signal<NoticeWishes>(CONSTANTS.NO_NOTICES);
  const hasDepartures = signal(true);
  const time = computed(() => wishes().time ?? '07:30');
  const ask = vi.fn<(asked: NoticeWishes) => Promise<NoticeProblem | undefined>>();
  const stop = vi.fn<() => Promise<void>>();
  const prepare = vi.fn<() => Promise<void>>();
  let fixture: ComponentFixture<NoticeSwitchComponent>;
  let element: HTMLElement;

  const morning = (): HTMLElement => find(element, '[data-automation=notice-morning] button');
  const departures = (): HTMLElement => find(element, '[data-automation=notice-departures] button');
  const field = (): HTMLInputElement => find(element, '[data-automation=notice-time]') as HTMLInputElement;
  /** Lets the component follow the answer: it does it a moment later. */
  const settle = async (): Promise<void> => {
    await new Promise(resolve => setTimeout(resolve));
    fixture.detectChanges();
  };
  /** Which are on, as who hears the page is told: the morning one, then the other. */
  const on = (): (string | null)[] =>
    [...element.querySelectorAll('[role=switch]')].map(each => each.getAttribute('aria-checked'));

  const said = (): string => textOf(find(element, '[aria-live=polite]'));

  /**
   * Has the device get some notices already.
   *
   * @param kept - which ones.
   */
  const has = (kept: NoticeWishes): void => {
    wishes.set(kept);
    fixture.detectChanges();
  };

  /**
   * Writes a time.
   *
   * @param value - the time; empty while it is half written.
   */
  const write = (value: string): void => {
    field().value = value;
    field().dispatchEvent(new Event('change'));
    fixture.detectChanges();
  };

  beforeEach(() => {
    state.set('ready');
    wishes.set(CONSTANTS.NO_NOTICES);
    hasDepartures.set(true);
    ask.mockImplementation(asked => {
      wishes.set(asked);
      return Promise.resolve(undefined);
    });
    stop.mockResolvedValue();
    fixture = render(NoticeSwitchComponent, {}, [
      { provide: NoticeService, useValue: { state, wishes, hasDepartures, time, ask, stop, prepare } },
    ]);
    element = fixture.nativeElement as HTMLElement;
  });

  it.each(Object.keys(CONSTANTS.NOTICE_TEXTS) as NoticeState[])(
    'Then on a device where they are %s there is something to switch, or why there is not',
    how => {
      expect.assertions(2);

      state.set(how);
      fixture.detectChanges();

      expect(said()).toBe(CONSTANTS.NOTICE_TEXTS[how]);
      expect(on()).toEqual(how === 'ready' ? ['false', 'false'] : []);
    },
  );

  it('Then where nobody knows when to leave there is the morning one alone', () => {
    expect.assertions(2);

    hasDepartures.set(false);
    fixture.detectChanges();

    expect(on()).toEqual(['false']);
    expect(textOf(element)).not.toContain('partire');
  });

  it('Then switching the morning one on asks for it at the time in the field, once', async () => {
    expect.assertions(6);
    write('06:45');

    expect(ask).not.toHaveBeenCalled();

    morning().click();
    morning().click();
    departures().click();
    fixture.detectChanges();

    expect(said()).toBe('Un attimo…');
    expect(morning().getAttribute('aria-busy')).toBe('true');
    expect(ask).toHaveBeenCalledExactlyOnceWith({ time: '06:45', departures: false });

    await settle();

    expect(morning().getAttribute('aria-busy')).toBe('false');
    expect(on()).toEqual(['true', 'false']);
  });

  it.each([
    ['the morning one, with the other', { time: null, departures: true }, morning, { time: '07:30', departures: true }],
    ['the other, alone', { time: null, departures: false }, departures, { time: null, departures: true }],
    [
      'the other, with the morning one',
      { time: '07:30', departures: false },
      departures,
      { time: '07:30', departures: true },
    ],
    [
      'the morning one off, and the other stays',
      { time: '07:30', departures: true },
      morning,
      { time: null, departures: true },
    ],
    [
      'the other off, and the morning one stays',
      { time: '07:30', departures: true },
      departures,
      { time: '07:30', departures: false },
    ],
  ])('Then one does not touch the other: %s', async (_case, before, which, after) => {
    expect.assertions(2);
    has(before);

    which().click();
    await settle();

    expect(ask).toHaveBeenCalledExactlyOnceWith(after);
    expect(stop).not.toHaveBeenCalled();
  });

  it.each([
    ['the morning one', { time: '07:00', departures: false }, morning],
    ['the other', { time: null, departures: true }, departures],
  ])('Then with the last one off (%s) nothing arrives any more', async (_case, before, which) => {
    expect.assertions(3);
    has(before);
    ask.mockResolvedValue('offline');
    write('08:00');
    await settle();
    ask.mockClear();

    which().click();
    fixture.detectChanges();

    expect(stop).toHaveBeenCalledOnce();
    expect(ask).not.toHaveBeenCalled();
    // What went wrong before is over too.
    expect(said()).toBe('');
  });

  it.each([
    ['offline', 'Non arrivo al server.'],
    ['no-address', 'Gli avvisi non si attivano: controlla la connessione e riprova.'],
  ] as const)(
    'Then what did not get through (%s) says why, and the time chosen stays there to try again',
    async (problem, text) => {
      expect.assertions(2);
      ask.mockResolvedValue(problem);
      write('06:45');

      morning().click();
      await settle();

      expect(said()).toBe(text);
      expect(field().value).toBe('06:45');
    },
  );

  it('Then once it is on a new time counts at once, but not a half written one', () => {
    expect.assertions(2);
    has({ time: '07:30', departures: true });

    write('');

    expect(ask).not.toHaveBeenCalled();

    write('08:15');

    expect(ask).toHaveBeenCalledExactlyOnceWith({ time: '08:15', departures: true });
  });

  it('Then a clock that changes at every stop of its wheels sends one time after the other, and the last one stays', async () => {
    expect.assertions(4);
    let end = (): void => undefined;
    ask.mockImplementation(
      asked =>
        new Promise(resolve => {
          end = (): void => {
            wishes.set(asked);
            resolve(undefined);
          };
        }),
    );
    has({ time: '07:30', departures: true });

    write('08:30');
    write('08:45');
    write('08:15');

    expect(ask).toHaveBeenCalledExactlyOnceWith({ time: '08:30', departures: true });

    end();
    await settle();

    expect(field().value).toBe('08:15');
    expect(ask.mock.calls).toEqual([[{ time: '08:30', departures: true }], [{ time: '08:15', departures: true }]]);

    end();
    await settle();

    expect(field().value).toBe('08:15');
  });

  it('Then who comes back to the app sees whether the notices have been allowed meanwhile', () => {
    expect.assertions(1);

    document.dispatchEvent(new Event('visibilitychange'));

    expect(prepare).toHaveBeenCalledOnce();
  });

  it('Then a new time that did not get through leaves the one the notice arrives at', async () => {
    expect.assertions(2);
    has({ time: '07:30', departures: false });
    ask.mockResolvedValue('offline');

    write('08:15');

    expect(field().value).toBe('08:15');

    await settle();

    expect(field().value).toBe('07:30');
  });
});
