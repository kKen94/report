import type { TripAnswer } from '@models';
import { ISLAND } from './place.mock';

/** A made-up trip, forty days after the Monday of the samples: six days on an island, with two places to sleep. */
export const TRIP: TripAnswer = {
  id: 1,
  name: 'Giro dell’isola',
  place: ISLAND,
  firstDay: '2027-02-06',
  lastDay: '2027-02-11',
  note: 'Prenotazione ABC123',
  stays: [
    {
      name: 'Locanda del Porto',
      where: 'Via del Porto 3',
      from: '2027-02-06',
      to: '2027-02-09',
      cancelBy: '2027-02-01',
      note: 'Chiavi al bar',
    },
    { name: 'Rifugio', from: '2027-02-09', to: '2027-02-11' },
  ],
};

/** The same one, begun the day before that Monday: four days, and a place to sleep until the last. */
export const TRIP_GOING_ON: TripAnswer = {
  ...TRIP,
  firstDay: '2026-12-27',
  lastDay: '2026-12-30',
  stays: [
    { name: 'Rifugio', from: '2026-12-27', to: '2026-12-29' },
    { name: 'Locanda', from: '2026-12-29', to: '2026-12-30' },
  ],
};
