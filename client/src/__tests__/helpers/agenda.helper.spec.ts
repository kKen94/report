import { describe, expect, it } from 'vitest';
import type { ReportAnswer } from '@models';
import { agendaOf } from '../../app/helpers/agenda.helper';
import {
  BIRTHDAY,
  CALL,
  CHECK_UP,
  DENTIST,
  DINNER,
  LATE_TRAIN,
  NIGHT_TRAIN,
  TOMORROW,
  WORK,
} from '../mocks/appointment.mock';
import { MONDAY } from '../mocks/day.mock';
import { ROME } from '../mocks/place.mock';
import { appointment, atHourOf, sampleReport } from '../support/sample-report';

type Appointments = ReportAnswer['days'][number]['appointments'];

/** An agenda, in the words a person reads. */
interface Read {
  title: string;
  /** What its tile adds, the lines one after the other. */
  details: string;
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
  const { words, details, fact, slice } = agendaOf(sampleReport({ days }), atHourOf(hour), ROME);
  const plain = (text: string): string => text.replaceAll('\u00a0', ' ');
  return {
    title: plain(`${words.lead} ${words.rest}`),
    details: plain(details.join(' | ')),
    fact: fact && plain(`${fact.title}: ${fact.text}`),
    slice,
  };
}

describe('Given how the day goes on', () => {
  it.each([
    ['an appointment is near', 10, [CALL], undefined, 'Un’ora e mezza libera, poi Videochiamata.', 'Alle 11:30'],
    [
      'it is far',
      10,
      [DINNER],
      undefined,
      'Niente fino alle 20, poi Cena con i cugini.',
      'Alle 20, Trattoria da Anna, via Verdi 8',
    ],
    ['it is going on', 12, [CALL, DINNER], undefined, 'Videochiamata, fino alle 12:15.', ''],
    ['the day is over', 14, [CALL], TOMORROW, 'Per oggi è tutto. Domani si comincia alle 9.', 'Riunione, Sala grande'],
    ['the evening is free', 19, [CALL], TOMORROW, 'Serata libera. Domani si comincia alle 9.', 'Riunione, Sala grande'],
    ['the day is free', 10, [], TOMORROW, 'Giornata libera. Domani si comincia alle 9.', 'Riunione, Sala grande'],
    ['something takes the whole day', 10, [appointment('Festa')], undefined, 'Festa, tutto il giorno.', ''],
    ['nothing is planned', 10, [], undefined, 'Giornata libera. Niente in vista.', ''],
    [
      'the next one is in the week',
      10,
      [],
      { day: '2026-12-31', appointments: [appointment('Veglione', [24 * 3 + 21, 24 * 3 + 23])] },
      'Giornata libera. Il prossimo impegno è giovedì.',
      'Veglione alle 21',
    ],
    [
      'the next one is weeks away',
      10,
      [],
      { day: '2027-01-08', appointments: [appointment('Dentista', [24 * 11 + 9, 24 * 11 + 10])] },
      'Giornata libera. Il prossimo impegno è l’8 gennaio.',
      'Dentista alle 9',
    ],
  ])('Then when %s it says so, and its tile what the title leaves out', (_case, hour, today, later, title, details) => {
    expect.assertions(1);

    expect(agendaAt(hour, today, later)).toMatchObject({ title, details });
  });

  it.each([
    [
      'there is time before leaving',
      10,
      [DENTIST],
      undefined,
      'Un’ora libera, poi si parte: Dentista.',
      'Parti alle 11:15, 25 minuti in auto, Via Lunga 12',
      'Parti alle 11:15: 25 minuti in auto, Via Lunga 12',
    ],
    [
      'there is a lot of it',
      3,
      [DENTIST],
      undefined,
      'Niente fino alle 11:15, poi si parte: Dentista.',
      'Parti alle 11:15, 25 minuti in auto, Via Lunga 12',
      'Parti alle 11:15: 25 minuti in auto, Via Lunga 12',
    ],
    [
      'it is time to go',
      11.25,
      [DENTIST],
      undefined,
      'È ora di partire: Dentista alle 12.',
      '25 minuti in auto, Via Lunga 12',
      'Alle 12: 25 minuti in auto, Via Lunga 12',
    ],
    ['they are there', 12, [DENTIST], undefined, 'Dentista, fino alle 13.', 'Via Lunga 12', 'Adesso: Via Lunga 12'],
    [
      'they leave tomorrow',
      19,
      [],
      CHECK_UP,
      'Serata libera. Domani si parte alle 8.',
      'Visita alle 9, Via Corta 3',
      'Domani parti alle 8: 1 ora e 12 in auto, Via Corta 3',
    ],
    [
      'they leave before midnight',
      19,
      [],
      NIGHT_TRAIN,
      'Serata libera. Si parte alle 23:45.',
      'Treno alle 0:30, Piazza Tonda 1',
      'Parti alle 23:45: 20 minuti in auto, Piazza Tonda 1',
    ],
    [
      'it is time to go, before midnight',
      23.8,
      [],
      NIGHT_TRAIN,
      'È ora di partire: Treno alle 0:30.',
      '20 minuti in auto, Piazza Tonda 1',
      'Domani alle 0:30: 20 minuti in auto, Piazza Tonda 1',
    ],
    [
      'they leave at midnight, which is where today ends',
      19,
      [],
      LATE_TRAIN,
      'Serata libera. Si parte a mezzanotte.',
      'Treno all’una, Piazza Tonda 1',
      'Parti a mezzanotte: 50 minuti in auto, Piazza Tonda 1',
    ],
    [
      'it is time to go while another one goes on',
      11.25,
      [WORK, DENTIST],
      undefined,
      'È ora di partire: Dentista alle 12.',
      '25 minuti in auto, Via Lunga 12',
      'Alle 12: 25 minuti in auto, Via Lunga 12',
    ],
    [
      'they leave before another one begins',
      10,
      [CALL, DENTIST],
      undefined,
      'Un’ora libera, poi si parte: Dentista.',
      'Parti alle 11:15, 25 minuti in auto, Via Lunga 12',
      'Parti alle 11:15: 25 minuti in auto, Via Lunga 12',
    ],
    [
      'it is time to go, and one without a way to go begins at the same hour',
      11.25,
      [BIRTHDAY, DENTIST],
      undefined,
      'È ora di partire: Dentista alle 12.',
      '25 minuti in auto, Via Lunga 12',
      'Alle 12: 25 minuti in auto, Via Lunga 12',
    ],
  ])('Then when %s it says when to leave', (_case, hour, today, later, title, details, fact) => {
    expect.assertions(1);

    expect(agendaAt(hour, today, later)).toMatchObject({ title, details, fact });
  });

  it.each([
    ['to the hour to leave', 8.25, [DENTIST], 25],
    ['to the start, once it is time to go', 11.4, [DENTIST], 5],
    ['to the end of the one going on, before it is time to go', 10.5, [WORK, DENTIST], 62.5],
    ['to the start, once it is time to go from another one', 11.4, [WORK, DENTIST], 5],
  ])('Then with a way to go the slice of the dial goes %s', (_case, hour, today, slice) => {
    expect.assertions(1);

    expect(agendaAt(hour, today).slice).toBeCloseTo(slice);
  });

  it('Then without a calendar it says that, and no time is called free', () => {
    expect.assertions(1);

    expect(agendaOf(sampleReport({ calendars: [] }), atHourOf(10), ROME)).toEqual({
      words: { lead: 'Nessun calendario,', rest: 'per ora.' },
      details: [],
      fact: undefined,
      slice: 0,
    });
  });

  it('Then a day that has already gone has nothing to say, as in a report read the day after', () => {
    expect.assertions(1);

    expect(agendaAt(34.5, [CALL], TOMORROW).title).toBe('Per oggi è tutto. Niente in vista.');
  });

  it.each([
    [
      'the next one is today',
      10,
      [DINNER],
      undefined,
      'Alle 20: Trattoria da Anna, via Verdi 8',
      'Alle 20, Trattoria da Anna, via Verdi 8',
    ],
    [
      'it is going on',
      21,
      [DINNER],
      undefined,
      'Adesso: Trattoria da Anna, via Verdi 8',
      'Trattoria da Anna, via Verdi 8',
    ],
    ['it is tomorrow', 10, [], TOMORROW, 'Domani alle 9: Sala grande', 'Riunione, Sala grande'],
    ['nobody says where', 10, [CALL], undefined, undefined, 'Alle 11:30'],
    [
      'it is later',
      10,
      [],
      { day: '2026-12-31', appointments: [appointment('Veglione', [24 * 3 + 21, 24 * 3 + 23], 'Piazza')] },
      undefined,
      'Veglione alle 21, Piazza',
    ],
    [
      'it is the day after tomorrow',
      10,
      [],
      { day: '2026-12-30', appointments: [appointment('Mostra', [24 * 2 + 9, 24 * 2 + 11], 'Piazza')] },
      undefined,
      'Mostra alle 9, Piazza',
    ],
  ])('Then when %s it says where, if anywhere, and so does its tile', (_case, hour, today, later, fact, details) => {
    expect.assertions(1);

    expect(agendaAt(hour, today, later)).toMatchObject({ fact, details });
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
