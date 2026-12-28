import { describe, expect, it } from 'vitest';
import { agendaPageOf } from '@helpers';
import { appointment, atHourOf, isoAt, sampleReport } from '../support/sample-report';

describe('Given the page of the agenda', () => {
  const report = sampleReport({
    calendars: [{ name: 'Lavoro', readAt: isoAt(2) }],
    days: [
      { day: '2026-12-28', appointments: [appointment('Cena', [20, 22])] },
      { day: '2026-12-31', appointments: [appointment('Veglione', [24 * 3 + 21, 24 * 3 + 23])] },
    ],
    deadlines: [{ id: 1, title: 'Pagare il bollo', day: '2026-12-29', done: false }],
  });

  it('Then it opens on today', () => {
    expect.assertions(2);

    const page = agendaPageOf(report, atHourOf(10), undefined);

    expect(page).toMatchObject({
      isConnected: true,
      agenda: { words: { rest: 'poi Cena.' } },
      minutes: 600,
      day: '2026-12-28',
      dayTitle: 'Oggi',
      events: [{ title: 'Cena' }],
      empty: 'Nessun impegno in calendario.',
      deadlines: [{ title: 'Pagare il bollo', detail: 'Domani' }],
    });
    expect([page.week.length, page.notes.length]).toEqual([7, 1]);
  });

  it('Then it goes to the day chosen, and back to today once that is past', () => {
    expect.assertions(2);

    expect(agendaPageOf(report, atHourOf(10), '2026-12-31')).toMatchObject({
      dayTitle: 'Giovedì 31 dicembre',
      events: [{ title: 'Veglione' }],
    });
    expect(agendaPageOf(report, atHourOf(24 * 4 + 10), '2026-12-31')).toMatchObject({ dayTitle: 'Oggi', events: [] });
  });

  it('Then a report of some days ago says when the appointments were read', () => {
    expect.assertions(1);

    expect(agendaPageOf(report, atHourOf(24 * 2 + 10), undefined).notes).toContainEqual(
      expect.stringMatching(/^Impegni letti lunedì/),
    );
  });

  it('Then without a calendar it says why it is empty', () => {
    expect.assertions(1);

    expect(agendaPageOf(sampleReport({ calendars: [] }), atHourOf(10), undefined)).toMatchObject({
      isConnected: false,
      empty: 'Nessun calendario collegato.',
    });
  });
});
