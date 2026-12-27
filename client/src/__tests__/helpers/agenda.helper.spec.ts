import { describe, expect, it } from 'vitest';
import type { ReportAnswer } from '@models';
import { agendaOf } from '../../app/helpers/agenda.helper';
import { appointment, atHourOf, sampleReport } from '../support/sample-report';

const ROME = 'Europe/Rome';
const MONDAY = '2026-12-28';
type Appointments = ReportAnswer['days'][number]['appointments'];

/** An agenda, in the words a person reads. */
interface Read {
  title: string;
  line: string;
  fact: string | undefined;
  slice: number;
}

/**
 * Reads the agenda of that Monday.
 *
 * @param hour - the hour it is.
 * @param today - the appointments of the day.
 * @param later - the ones of another day, with the day.
 * @returns the agenda, with ordinary spaces.
 */
function agendaAt(hour: number, today: Appointments, later?: ReportAnswer['days'][number]): Read {
  const days = [...(today.length > 0 ? [{ day: MONDAY, appointments: today }] : []), ...(later ? [later] : [])];
  const { words, line, fact, slice } = agendaOf(sampleReport({ days }), atHourOf(hour), ROME);
  const plain = (text: string): string => text.replaceAll('\u00a0', ' ');
  return {
    title: plain(`${words.lead} ${words.rest}`),
    line: plain(line),
    fact: fact && plain(`${fact.title}: ${fact.text}`),
    slice,
  };
}

const CALL = appointment('Videochiamata', [11.5, 12.25]);
const DINNER = appointment('Cena con i cugini.', [20, 23], 'Trattoria da Anna, via Verdi 8');
const TOMORROW = { day: '2026-12-29', appointments: [appointment('Riunione', [33, 34], 'Sala grande')] };

describe('Given how the day goes on', () => {
  it.each([
    [
      'an appointment is near',
      10,
      [CALL],
      undefined,
      'Un’ora e mezza libera, poi Videochiamata.',
      'Videochiamata alle 11:30',
    ],
    ['it is far', 10, [DINNER], undefined, 'Niente fino alle 20, poi Cena con i cugini.', 'Cena con i cugini alle 20'],
    [
      'it is going on',
      12,
      [CALL, DINNER],
      undefined,
      'Videochiamata, fino alle 12:15.',
      'Videochiamata, fino alle 12:15',
    ],
    [
      'the day is over',
      14,
      [CALL],
      TOMORROW,
      'Per oggi è tutto. Domani si comincia alle 9.',
      'Domani: Riunione alle 9',
    ],
    [
      'the evening is free',
      19,
      [CALL],
      TOMORROW,
      'Serata libera. Domani si comincia alle 9.',
      'Domani: Riunione alle 9',
    ],
    ['the day is free', 10, [], TOMORROW, 'Giornata libera. Domani si comincia alle 9.', 'Domani: Riunione alle 9'],
    [
      'something takes the whole day',
      10,
      [appointment('Festa')],
      undefined,
      'Festa, tutto il giorno.',
      'Nessun impegno in vista',
    ],
    ['nothing is planned', 10, [], undefined, 'Giornata libera. Niente in vista.', 'Nessun impegno in vista'],
    [
      'the next one is in the week',
      10,
      [],
      { day: '2026-12-31', appointments: [appointment('Veglione', [24 * 3 + 21, 24 * 3 + 23])] },
      'Giornata libera. Il prossimo impegno è giovedì.',
      'Giovedì: Veglione',
    ],
    [
      'the next one is weeks away',
      10,
      [],
      { day: '2027-01-08', appointments: [appointment('Dentista', [24 * 11 + 9, 24 * 11 + 10])] },
      'Giornata libera. Il prossimo impegno è l’8 gennaio.',
      'L’8 gennaio: Dentista',
    ],
  ])('Then when %s it says so', (_case, hour, today, later, title, line) => {
    expect.assertions(2);

    const agenda = agendaAt(hour, today, later);

    expect(agenda.title).toBe(title);
    expect(agenda.line).toBe(line);
  });

  it('Then without a calendar it says that, and no time is called free', () => {
    expect.assertions(1);

    expect(agendaOf(sampleReport({ calendars: [] }), atHourOf(10), ROME)).toEqual({
      words: { lead: 'Nessun calendario,', rest: 'per ora.' },
      line: 'Nessun calendario collegato',
      fact: undefined,
      slice: 0,
    });
  });

  it('Then a day that has already gone has nothing to say, as in a report read the day after', () => {
    expect.assertions(1);

    expect(agendaAt(34.5, [CALL], TOMORROW).title).toBe('Per oggi è tutto. Niente in vista.');
  });

  it.each([
    ['the next one is today', 10, [DINNER], undefined, 'Alle 20: Trattoria da Anna, via Verdi 8'],
    ['it is going on', 21, [DINNER], undefined, 'Adesso: Trattoria da Anna, via Verdi 8'],
    ['it is tomorrow', 10, [], TOMORROW, 'Domani alle 9: Sala grande'],
    ['nobody says where', 10, [CALL], undefined, undefined],
    [
      'it is later',
      10,
      [],
      { day: '2026-12-31', appointments: [appointment('Veglione', [24 * 3 + 21, 24 * 3 + 23], 'Piazza')] },
      undefined,
    ],
  ])('Then when %s it says where, if anywhere', (_case, hour, today, later, fact) => {
    expect.assertions(1);

    expect(agendaAt(hour, today, later).fact).toBe(fact);
  });

  it.each([
    ['until the next one', 11, [appointment('Pranzo', [14, 15])], 25],
    ['until the one going on ends', 14, [appointment('Pranzo', [14, 17]), DINNER], 25],
    ['all of it, when nothing comes', 10, [], 100],
    ['all of it, when the next one is farther than the dial goes', 6, [DINNER], 100],
  ])('Then the slice of the dial goes %s', (_case, hour, today, slice) => {
    expect.assertions(1);

    expect(agendaAt(hour, today).slice).toBe(slice);
  });

  it('Then a title as long as a page is cut', () => {
    expect.assertions(1);
    const long = appointment('Presentazione dei risultati del progetto alla direzione', [11, 12]);

    expect(agendaAt(10, [long]).title).toBe('Un’ora libera, poi Presentazione dei risultati del…');
  });
});
