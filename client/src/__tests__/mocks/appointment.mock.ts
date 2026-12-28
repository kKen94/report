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
export const TOMORROW = { day: '2026-12-29', appointments: [appointment('Riunione', [33, 34], 'Sala grande')] };
