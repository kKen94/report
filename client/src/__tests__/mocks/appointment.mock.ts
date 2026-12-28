import { appointment, isoAt } from '../support/sample-report';

/** Two appointments of the sample Monday, one with its place, and the day after with its own. */
export const CALL = appointment('Videochiamata', [11.5, 12.25]);
export const DINNER = appointment('Cena con i cugini.', [20, 23], 'Trattoria da Anna, via Verdi 8');
/** One to leave for, 25 minutes away, and the same the day after. */
export const DENTIST = {
  ...appointment('Dentista', [12, 13], 'Via Lunga 12'),
  departure: { at: isoAt(11.25), minutes: 25 },
};
export const CHECK_UP = {
  day: '2026-12-29',
  appointments: [{ ...appointment('Visita', [33, 34], 'Via Corta 3'), departure: { at: isoAt(32), minutes: 72 } }],
};
/** A train of the first half hour of the day after, to leave for before midnight. */
export const NIGHT_TRAIN = {
  day: '2026-12-29',
  appointments: [
    { ...appointment('Treno', [24.5, 24.5], 'Piazza Tonda 1'), departure: { at: isoAt(23.75), minutes: 20 } },
  ],
};
/** One of one in the morning, to leave for at midnight sharp. */
export const LATE_TRAIN = {
  day: '2026-12-29',
  appointments: [{ ...appointment('Treno', [25, 25], 'Piazza Tonda 1'), departure: { at: isoAt(24), minutes: 50 } }],
};
/** What the dentist can come in the middle of, and what begins when it does, without a way to go. */
export const WORK = appointment('Lavoro', [9, 18]);
export const BIRTHDAY = appointment('Compleanno', [12, 13]);
/** One of tonight that goes on past midnight, and one of three days from tomorrow, both to leave for. */
export const PARTY = {
  ...appointment('Festa', [21, 25], 'Via Larga 5'),
  departure: { at: isoAt(20.25), minutes: 30 },
};
export const CONFERENCE = {
  ...appointment('Conferenza', [33, 90], 'Via Corta 3'),
  departure: { at: isoAt(32.25), minutes: 25 },
};
export const TOMORROW = { day: '2026-12-29', appointments: [appointment('Riunione', [33, 34], 'Sala grande')] };
