import { signal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PlacePickerComponent } from '@components';
import type { LoadProblem, Loadable, Place, Report } from '@models';
import { ReportService } from '@services';
import { find, render, textOf } from '../support/render';
import { sampleReport } from '../support/sample-report';

const TOKYO: Place = {
  id: 9,
  name: 'Tokyo',
  area: 'Giappone',
  latitude: 35.7,
  longitude: 139.7,
  timeZone: 'Asia/Tokyo',
};
const NOTHING_ASKED: Loadable<{ places: Place[] }> = {
  value: undefined,
  answered: false,
  loading: false,
  problem: undefined,
};

describe('Given the choice of the place', () => {
  const report = signal<Report | undefined>(undefined);
  const found = signal(NOTHING_ASKED);
  const searchPlaces = vi.fn<(name: string) => void>();
  const choosePlace = vi.fn<(place: Place) => Promise<LoadProblem | undefined>>();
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

  beforeEach(() => {
    report.set(sampleReport({ recentPlaces: [TOKYO] }));
    found.set(NOTHING_ASKED);
    choosePlace.mockResolvedValue(undefined);
    fixture = render(PlacePickerComponent, {}, [
      { provide: ReportService, useValue: { report, found, searchPlaces, choosePlace } },
    ]);
    element = fixture.nativeElement as HTMLElement;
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

      expect(choosePlace).toHaveBeenCalledExactlyOnceWith(TOKYO);
      expect(moved).toHaveBeenCalledOnce();
      expect(messageOf()).toBe('');
      expect((find(element, '[data-automation=place-name]') as HTMLInputElement).value).toBe('');
    });

    it('Then a move that did not get through says why, until something else is written', async () => {
      expect.assertions(3);
      choosePlace.mockResolvedValue('offline');

      tapTokyo();
      await settle();

      expect(moved).not.toHaveBeenCalled();
      expect(messageOf()).toBe('Non arrivo al server.');

      write('b');

      expect(messageOf()).toBe('');
    });
  });
});
