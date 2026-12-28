import { signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PlacePickerComponent } from '@components';
import type { LoadProblem, Place, PositionProblem, Report } from '@models';
import { PlaceService, ReportService } from '@services';
import { NOTHING_ASKED, TOKYO } from '../mocks/place.mock';
import { HERE } from '../mocks/position.mock';
import { find, render, textOf } from '../support/render';
import { sampleReport } from '../support/sample-report';

describe('Given the choice of the place', () => {
  const report = signal<Report | undefined>(undefined);
  const found = signal(NOTHING_ASKED);
  const searchPlaces = vi.fn<(name: string) => void>();
  const choose = vi.fn<(place: Place) => Promise<LoadProblem | undefined>>();
  const follow = vi.fn<() => Promise<PositionProblem | undefined>>();
  const isFollowed = signal(false);
  const isBlocked = signal(false);
  let fixture: ComponentFixture<PlacePickerComponent>;
  let element: HTMLElement;

  /** @returns the places to choose from: each with whether it is the one the report is of. */
  const places = (): [string, string | null][] => {
    fixture.detectChanges();
    return [...element.querySelectorAll('[data-automation=place]')].map(place => [
      textOf(place),
      place.getAttribute('aria-pressed'),
    ]);
  };

  /**
   * Writes in the search.
   *
   * @param text - the text.
   */
  const write = (text: string): void => {
    const field = find(element, '[data-automation=place-name]') as HTMLInputElement;
    field.value = text;
    field.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };

  /** Lets the component follow the answer: it does it a moment later. */
  const settle = async (): Promise<void> => {
    await new Promise(resolve => setTimeout(resolve));
    fixture.detectChanges();
  };

  const messageOf = (): string => textOf(find(element, '[aria-live=polite]'));

  /**
   * Opens the choice.
   *
   * @param canFollow - whether this device can say where it is.
   */
  const open = (canFollow: boolean): void => {
    TestBed.resetTestingModule();
    fixture = render(PlacePickerComponent, {}, [
      { provide: ReportService, useValue: { report, found, searchPlaces } },
      { provide: PlaceService, useValue: { canFollow, isFollowed, isBlocked, choose, follow } },
    ]);
    element = fixture.nativeElement as HTMLElement;
  };

  beforeEach(() => {
    report.set(sampleReport({ recentPlaces: [TOKYO] }));
    found.set(NOTHING_ASKED);
    isFollowed.set(false);
    isBlocked.set(false);
    choose.mockResolvedValue(undefined);
    follow.mockResolvedValue(undefined);
    open(true);
  });

  describe('When this device can say where it is', () => {
    const button = (): HTMLElement => find(element, '[data-automation=follow]');
    const moved = vi.fn<() => void>();

    beforeEach(() => {
      fixture.componentInstance.moved.subscribe(moved);
    });

    it('Then a tap has the report go there', async () => {
      expect.assertions(5);

      expect([textOf(button()), button().getAttribute('aria-pressed')]).toEqual(['Dove mi trovo', 'false']);

      button().click();
      fixture.detectChanges();

      expect(messageOf()).toBe('Cerco dove sei…');

      await settle();

      expect(follow).toHaveBeenCalledOnce();
      expect(moved).toHaveBeenCalledOnce();
      expect(messageOf()).toBe('');
    });

    it.each<[PositionProblem, string]>([
      [
        'blocked',
        'Mi serve il permesso per la posizione. Se non te lo chiede più, riattivalo nelle impostazioni del telefono o del browser.',
      ],
      ['not-found', 'Non trovo la tua posizione: riprova tra poco, o cerca la città.'],
      ['offline', 'Non arrivo al server.'],
    ])('Then it says why it did not (%s)', async (problem, message) => {
      expect.assertions(2);
      follow.mockResolvedValue(problem);

      button().click();
      await settle();

      expect(moved).not.toHaveBeenCalled();
      expect(messageOf()).toBe(message);
    });

    it('Then one that is followed says how, and its point is not among the places', () => {
      expect.assertions(4);
      const followed = '[data-automation=followed]';

      expect(element.querySelector(followed)).toBeNull();

      report.set(sampleReport({ place: HERE, recentPlaces: [TOKYO] }));
      isFollowed.set(true);

      expect(places()).toEqual([['Tokyo', 'false']]);
      expect(button().getAttribute('aria-pressed')).toBe('true');
      expect(textOf(find(element, followed))).toContain('Il posto si aggiorna quando apri l’app');
    });

    it('Then where another device is, is a place as the others', () => {
      expect.assertions(1);
      report.set(sampleReport({ place: HERE, recentPlaces: [TOKYO] }));

      expect(places()).toEqual([
        ['Borgo Alto', 'true'],
        ['Tokyo', 'false'],
      ]);
    });

    it('Then a town the report has just been sent to is there, even before this device is no longer followed', () => {
      expect.assertions(1);
      isFollowed.set(true);

      expect(places()).toEqual([
        ['Borgo', 'true'],
        ['Tokyo', 'false'],
      ]);
    });

    it('Then who refused while the app was opening finds out why here, until they look for a place', () => {
      expect.assertions(2);
      isBlocked.set(true);
      fixture.detectChanges();

      expect(messageOf()).toMatch(/^Mi serve il permesso per la posizione/);

      write('tok');

      expect(messageOf()).toBe('');
    });

    it('Then it is not there during a search, nor is what it says', () => {
      expect.assertions(2);
      isFollowed.set(true);
      write('tok');

      expect(element.querySelector('[data-automation=follow]')).toBeNull();
      expect(element.querySelector('[data-automation=followed]')).toBeNull();
    });
  });

  it('Then a device that cannot say where it is has no button for it', () => {
    expect.assertions(1);
    open(false);

    expect(element.querySelector('[data-automation=follow]')).toBeNull();
  });

  it('Then the places are the one the report is of, and the ones before it', () => {
    expect.assertions(2);

    expect(places()).toEqual([
      ['Borgo', 'true'],
      ['Tokyo', 'false'],
    ]);

    report.set(undefined);

    expect(places()).toEqual([]);
  });

  it('Then the first time there are only the ones before, if any', () => {
    expect.assertions(1);
    report.set(sampleReport({ place: undefined, recentPlaces: [TOKYO] }));

    expect(places()).toEqual([['Tokyo', 'false']]);
  });

  describe('When a name is written', () => {
    it('Then it is looked for from its second letter, without the spaces around it', () => {
      expect.assertions(3);

      write(' t ');

      expect(searchPlaces).not.toHaveBeenCalled();
      expect(places()).toHaveLength(2);

      write(' tok ');

      expect(searchPlaces).toHaveBeenCalledExactlyOnceWith('tok');
    });

    it('Then the places are the ones found, each with where it is', () => {
      expect.assertions(3);
      write('tok');

      expect(places()).toEqual([]);

      found.set({ ...NOTHING_ASKED, answered: true, value: { places: [TOKYO] } });

      expect(places()).toEqual([['Tokyo Giappone', 'false']]);
      expect(messageOf()).toBe('');
    });

    it('Then a name nobody has is said to be, once the answer is of that name', () => {
      expect.assertions(2);
      write('xyz');
      found.set({ ...NOTHING_ASKED, value: { places: [] } });
      fixture.detectChanges();

      expect(messageOf()).toBe('');

      found.set({ ...NOTHING_ASKED, answered: true, value: { places: [] } });
      fixture.detectChanges();

      expect(messageOf()).toBe('Non trovo «xyz».');
    });

    it('Then a search that did not get through says why', () => {
      expect.assertions(1);
      write('tok');
      found.set({ ...NOTHING_ASKED, problem: 'offline' });
      fixture.detectChanges();

      expect(messageOf()).toBe('Non arrivo al server.');
    });
  });

  describe('When a place is chosen', () => {
    const moved = vi.fn<() => void>();

    beforeEach(() => {
      fixture.componentInstance.moved.subscribe(moved);
    });

    const tapTokyo = (): void => {
      find(element, '[data-automation=place]:not([aria-pressed=true])').click();
      fixture.detectChanges();
    };

    it('Then the report goes there, and the search is empty again', async () => {
      expect.assertions(5);
      write('tok');
      found.set({ ...NOTHING_ASKED, answered: true, value: { places: [TOKYO] } });
      fixture.detectChanges();

      tapTokyo();

      expect(messageOf()).toBe('Vado a Tokyo…');

      // A second tap while it is moving asks for nothing more.
      tapTokyo();
      await settle();

      expect(choose).toHaveBeenCalledExactlyOnceWith(TOKYO);
      expect(moved).toHaveBeenCalledOnce();
      expect(messageOf()).toBe('');
      expect((find(element, '[data-automation=place-name]') as HTMLInputElement).value).toBe('');
    });

    it('Then a move that did not get through says why, until something else is written', async () => {
      expect.assertions(3);
      choose.mockResolvedValue('offline');

      tapTokyo();
      await settle();

      expect(moved).not.toHaveBeenCalled();
      expect(messageOf()).toBe('Non arrivo al server.');

      write('b');

      expect(messageOf()).toBe('');
    });
  });
});
