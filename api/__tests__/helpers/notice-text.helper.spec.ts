import { describe, expect, it } from 'vitest';
import { morningNotice, welcomeNotice } from '@helpers';
import type { Report } from '@models';
import { appointment, sampleDeadline, sampleReport, wholeDay } from '../support/sample-report.ts';
import { at, sampleWeather } from '../support/sample-weather.ts';

/**
 * @param changes - what the report has.
 * @returns the text of its notice, under the title.
 */
function bodyOf(changes: Partial<Report>): string {
  return morningNotice(sampleReport(changes)).notification.body;
}

describe('Given the report of the morning', () => {
  describe('When it becomes a notice', () => {
    it('Then the title is the one of the moment, and a tap opens the page of today', () => {
      expect.assertions(2);

      const headlines = [
        { from: at(0), lead: 'Stanotte piove.', rest: 'Oggi torna il sole.' },
        { from: at(6), lead: 'Sole fino alle 16:45.', rest: 'Serve la giacca.' },
        { from: at(16), lead: 'Esci adesso,', rest: 'il sole cala alle 16:45.' },
      ];
      const { notification } = morningNotice(sampleReport({ weather: sampleWeather({ headlines }) }));

      expect(notification.title).toBe('Sole fino alle 16:45. Serve la giacca.');
      expect(notification.data.onActionClick.default).toEqual({ operation: 'navigateLastFocusedOrOpen', url: '/oggi' });
    });

    it('Then without the weather, or without a place, it still comes', () => {
      expect.assertions(1);

      expect(morningNotice(sampleReport({ weather: null, place: null })).notification).toMatchObject({
        title: 'Il rapporto di oggi è pronto.',
        body: 'Nessun impegno oggi.',
      });
    });
  });

  describe('When there are appointments', () => {
    it.each([
      ['one', [appointment('Dentista', 9.5)], 'Alle 9:30 Dentista.'],
      ['two', [appointment('Dentista', 9.5), appointment('Cena', 20)], 'Alle 9:30 Dentista, e un altro impegno.'],
      [
        'three',
        [appointment('Dentista', 9.5), appointment('Riunione', 15), appointment('Cena', 20)],
        'Alle 9:30 Dentista, e altri 2 impegni.',
      ],
      ['a whole day', [wholeDay('Ferie')], 'Oggi: Ferie.'],
      ['a whole day and an hour', [wholeDay('Ferie'), appointment('Cena', 20)], 'Oggi: Ferie.\nAlle 20:00 Cena.'],
      ['one that is over', [appointment('Turno di notte', 1, 6)], 'Nessun impegno oggi.'],
    ])('Then with %s the notice says it as it is', (_case, appointments, expected) => {
      expect.assertions(1);

      expect(bodyOf({ days: [{ day: '2027-01-04', appointments }] })).toBe(expected);
    });

    // The notice is written some seconds after its own minute.
    it.each([
      ['one that begins at that minute', [appointment('Riunione', 7, 8)], 'Alle 7:00 Riunione.'],
      ['one of that minute that has no length', [appointment('Pillola', 7, 7)], 'Alle 7:00 Pillola.'],
      ['one that is going on', [appointment('Turno', 6, 14)], 'Alle 6:00 Turno.'],
      ['one that goes on from yesterday', [appointment('Fiera', -15, 42)], 'Oggi: Fiera.'],
      ['one that ended in the night', [appointment('Concerto', -3, 0.5)], 'Nessun impegno oggi.'],
      [
        'one that is over and one to come',
        [appointment('Palestra', 5, 6), appointment('Dentista', 9.5)],
        'Alle 9:30 Dentista.',
      ],
      [
        'one that is going on and one to come',
        [appointment('Turno', 6, 14), appointment('Dentista', 16)],
        'Alle 16:00 Dentista, e un altro impegno.',
      ],
    ])('Then with %s the notice says it as it is', (_case, appointments, expected) => {
      expect.assertions(1);

      const writtenAt = at(7 + 20 / 3_600);

      expect(bodyOf({ writtenAt, days: [{ day: '2027-01-04', appointments }] })).toBe(expected);
    });

    it('Then the ones of tomorrow wait for tomorrow', () => {
      expect.assertions(1);

      expect(bodyOf({ days: [{ day: '2027-01-05', appointments: [appointment('Cena', 44)] }] })).toBe(
        'Nessun impegno oggi.',
      );
    });

    it.each([
      ['there is no calendar', []],
      ['none has ever answered', [{ key: 'home', name: null, readAt: null }]],
    ])('Then when %s it does not say that the day is free', (_case, calendars) => {
      expect.assertions(1);

      expect(bodyOf({ calendars })).toBe('');
    });
  });

  describe('When there is something to do', () => {
    it('Then it says what is due today and what is late, and not what is done or can wait', () => {
      expect.assertions(1);

      const deadlines = [
        sampleDeadline({ id: 1, title: 'Bolletta', day: '2027-01-02' }),
        sampleDeadline({ id: 2, title: 'Bollo' }),
        sampleDeadline({ id: 3, title: 'Tagliando' }),
        sampleDeadline({ id: 4, title: 'Fatta', doneAt: at(1) }),
        sampleDeadline({ id: 5, title: 'Domani', day: '2027-01-05' }),
      ];

      expect(bodyOf({ deadlines })).toBe('Nessun impegno oggi.\nScade oggi: Bollo, Tagliando.\nIn ritardo: Bolletta.');
    });
  });
});

describe('Given a browser that has just asked for the notice', () => {
  it('Then the first one says when the others will come', () => {
    expect.assertions(2);

    expect(welcomeNotice('07:30').notification.body).toBe('Ogni mattina alle 7:30 arriva qui il rapporto del giorno.');
    expect(welcomeNotice('10:00').notification.body).toContain('alle 10:00');
  });
});
