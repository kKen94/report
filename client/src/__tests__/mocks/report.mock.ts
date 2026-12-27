import { appointment, sampleAnswer, sampleWeather } from '../support/sample-report';
import { MONDAY } from './day.mock';

/** A Monday with a call, some rain in the afternoon, and a deadline. */
export const TODAY_ANSWER = sampleAnswer({
  weather: sampleWeather(['cloud', 14], ['rain', 4], ['cloud', 1]),
  days: [{ day: MONDAY, appointments: [appointment('Videochiamata', [11.5, 12.25])] }],
  deadlines: [{ id: 1, title: 'Pagare il bollo', day: '2026-12-29', done: false }],
});

/**
 * A Monday with a feast, something over and something to come; another day with an appointment; two deadlines, one
 * done.
 */
export const AGENDA_ANSWER = sampleAnswer({
  days: [
    {
      day: MONDAY,
      appointments: [
        appointment('Festa'),
        appointment('Corsa', [7, 8]),
        appointment('Cena', [20, 22], 'Trattoria da Anna'),
      ],
    },
    { day: '2026-12-31', appointments: [appointment('Veglione', [24 * 3 + 21, 24 * 3 + 23])] },
  ],
  deadlines: [
    { id: 1, title: 'Pagare il bollo', day: '2026-12-29', done: false },
    { id: 2, title: 'Libri', day: '2026-12-30', note: 'Sono tre', done: true },
  ],
});

/** Two deadlines still to do. */
export const DEADLINES_ANSWER = sampleAnswer({
  deadlines: [
    { id: 1, title: 'Bollo', day: '2026-12-31', done: false },
    { id: 2, title: 'Libri', day: '2027-01-02', done: false },
  ],
});
