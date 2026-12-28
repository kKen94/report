import type { Parcel } from '@models';

/** A parcel that comes on the Monday of the samples, in the morning. */
export const BOOTS: Parcel = {
  id: 1,
  title: 'Scarponi',
  step: 'out',
  day: '2026-12-28',
  from: '10:00',
  to: '13:00',
  courier: 'Corriere Lento',
  code: 'BOOTS1',
  arrived: false,
};

/** One to pick up by the Friday after. */
export const LAMP: Parcel = {
  id: 2,
  title: 'Lampada',
  step: 'ready',
  where: 'Edicola di Via del Porto 3',
  keptUntil: '2027-01-01',
  note: 'Codice 4321',
  arrived: false,
};

/** One of which nobody knows when it comes. */
export const BOOK: Parcel = { id: 3, title: 'Un libro', step: 'sent', arrived: false };
