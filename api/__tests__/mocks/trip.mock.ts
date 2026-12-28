import type { NewTrip, Stay, TripDraft } from '@models';
import { ISLAND } from './place.mock.ts';

/** A made-up place to sleep, of which everything is known. */
export const INN: Stay = {
  name: 'Locanda del Porto',
  where: 'Via del Porto 3',
  from: '2027-02-06',
  to: '2027-02-09',
  cancelBy: '2027-02-01',
  note: 'Chiavi al bar',
};

/** Another one, of which only what must be said is known. */
export const HUT: Stay = {
  name: 'Rifugio',
  where: null,
  from: '2027-02-09',
  to: '2027-02-11',
  cancelBy: null,
  note: null,
};

/** One more, booked later: for the same nights as the hut, until the person chooses. */
export const CABIN: Stay = { ...HUT, name: 'Capanno' };

/** A made-up trip of six days, a month after the first day of the samples, as somebody tells it. */
export const TRIP_DRAFT: TripDraft = {
  name: 'Giro dell’isola',
  placeId: ISLAND.id,
  firstDay: '2027-02-06',
  lastDay: '2027-02-11',
  note: 'Prenotazione ABC123',
  stays: [INN, HUT],
};

/** The same one, as it is written. */
export const NEW_TRIP: NewTrip = {
  name: 'Giro dell’isola',
  place: ISLAND,
  firstDay: '2027-02-06',
  lastDay: '2027-02-11',
  note: 'Prenotazione ABC123',
  stays: [INN, HUT],
};
