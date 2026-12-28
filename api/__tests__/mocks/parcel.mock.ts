import type { NewParcel, ParcelDraft } from '@models';

/** A made-up parcel on its way, of which only what must be said is known. */
export const BOOTS: NewParcel = {
  title: 'Scarponi',
  step: 'sent',
  day: null,
  from: null,
  to: null,
  where: null,
  keptUntil: null,
  courier: null,
  code: null,
  note: null,
  arrivedAt: null,
};

/** Another one, which waits to be picked up, of which everything is known. */
export const LAMP: NewParcel = {
  ...BOOTS,
  title: 'Lampada',
  step: 'ready',
  where: 'Edicola di Via del Porto 3',
  keptUntil: '2027-01-08',
  courier: 'Corriere Lento',
  code: 'LAMP123',
  note: 'Codice 4321',
};

/** The first one, as somebody tells its last news. */
export const BOOTS_NEWS: ParcelDraft = {
  title: 'Scarponi',
  step: 'out',
  day: '2027-01-04',
  from: '10:00',
  to: '13:00',
  code: 'BOOTS1',
};
