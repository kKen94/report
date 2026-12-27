import { signal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CONSTANTS } from '@constants';
import type { NoticeProblem, NoticeState } from '@models';
import { NoticeService } from '@services';
import { NoticeSwitchComponent } from '../../app/components/utils/notice-switch/notice-switch.component';
import { find, render, textOf } from '../support/render';

describe('Given the switch of the morning notice', () => {
  const state = signal<NoticeState>('off');
  const time = signal('07:30');
  const ask = vi.fn<(time: string) => Promise<NoticeProblem | undefined>>();
  const stop = vi.fn<() => Promise<void>>();
  const prepare = vi.fn<() => Promise<void>>();
  let fixture: ComponentFixture<NoticeSwitchComponent>;
  let element: HTMLElement;

  const toggle = (): HTMLElement => find(element, '[data-automation=notice-switch]');
  const field = (): HTMLInputElement => find(element, '[data-automation=notice-time]') as HTMLInputElement;
  /** Lets the component follow the answer: it does it a moment later. */
  const settle = async (): Promise<void> => {
    await new Promise(resolve => setTimeout(resolve));
    fixture.detectChanges();
  };

  const said = (): string => textOf(find(element, '[aria-live=polite]'));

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
    state.set('off');
    time.set('07:30');
    ask.mockResolvedValue(undefined);
    stop.mockResolvedValue();
    fixture = render(NoticeSwitchComponent, {}, [
      { provide: NoticeService, useValue: { state, time, ask, stop, prepare } },
    ]);
    element = fixture.nativeElement as HTMLElement;
  });

  it.each(Object.keys(CONSTANTS.NOTICE_TEXTS) as NoticeState[])(
    'Then on a device where it is %s it says so, with a switch only where there is something to switch',
    how => {
      expect.assertions(2);

      state.set(how);
      fixture.detectChanges();

      expect(said()).toBe(CONSTANTS.NOTICE_TEXTS[how]);
      expect(element.querySelector('[role=switch]')?.getAttribute('aria-checked')).toBe(
        { on: 'true', off: 'false', install: undefined, blocked: undefined, unsupported: undefined }[how],
      );
    },
  );

  it('Then switching it on asks for it at the time in the field, once', async () => {
    expect.assertions(5);
    write('06:45');

    expect(ask).not.toHaveBeenCalled();

    toggle().click();
    toggle().click();
    fixture.detectChanges();

    expect(said()).toBe('Un attimo…');
    expect(toggle().getAttribute('aria-busy')).toBe('true');
    expect(ask).toHaveBeenCalledExactlyOnceWith('06:45');

    await settle();

    expect(toggle().getAttribute('aria-busy')).toBe('false');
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

      toggle().click();
      await settle();

      expect(said()).toBe(text);
      expect(field().value).toBe('06:45');
    },
  );

  it('Then switching it off stops it', () => {
    expect.assertions(2);
    state.set('on');
    fixture.detectChanges();

    toggle().click();

    expect(stop).toHaveBeenCalledOnce();
    expect(ask).not.toHaveBeenCalled();
  });

  it('Then once it is on a new time counts at once, but not a half written one', () => {
    expect.assertions(2);
    state.set('on');
    fixture.detectChanges();

    write('');

    expect(ask).not.toHaveBeenCalled();

    write('08:15');

    expect(ask).toHaveBeenCalledExactlyOnceWith('08:15');
  });

  it('Then a clock that changes at every stop of its wheels sends one time after the other, and the last one stays', async () => {
    expect.assertions(4);
    let end = (): void => undefined;
    ask.mockImplementation(
      asked =>
        new Promise(resolve => {
          end = (): void => {
            time.set(asked);
            resolve(undefined);
          };
        }),
    );
    state.set('on');
    fixture.detectChanges();

    write('08:30');
    write('08:45');
    write('08:15');

    expect(ask).toHaveBeenCalledExactlyOnceWith('08:30');

    end();
    await settle();

    expect(field().value).toBe('08:15');
    expect(ask.mock.calls).toEqual([['08:30'], ['08:15']]);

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
    state.set('on');
    ask.mockResolvedValue('offline');
    fixture.detectChanges();

    write('08:15');

    expect(field().value).toBe('08:15');

    await settle();

    expect(field().value).toBe('07:30');
  });
});
