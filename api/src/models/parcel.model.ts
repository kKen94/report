import type { CONSTANTS } from '@constants';

/** Something on its way to the person. */
export interface Parcel {
  id: number;
  /** What is in it. */
  title: string;
  /** How far it is; of one that has arrived, how far it was. */
  step: (typeof CONSTANTS.PARCELS.STEPS)[number];
  /** The day it arrives, as `YYYY-MM-DD`; `null` until somebody says so, and of one that waits to be picked up. */
  day: string | null;
  /** The hours of that day it arrives between, as `HH:MM`; `null` for the one nobody says. */
  from: string | null;
  to: string | null;
  /** Where it is picked up; `null` for one that comes home, or when nobody says. */
  where: string | null;
  /** The last day to pick it up; `null` until it waits there. */
  keptUntil: string | null;
  /** Who brings it, and its code there: the same code is the same parcel. */
  courier: string | null;
  code: string | null;
  note: string | null;
  /** When it arrived; `null` while it is on its way. */
  arrivedAt: Date | null;
}

/** What a new parcel holds. */
export type NewParcel = Omit<Parcel, 'id'>;

/** A parcel as somebody tells it: what is left out stays as it is, and `null` takes it out. */
export interface ParcelDraft extends Pick<Parcel, 'title'>, Partial<Omit<NewParcel, 'title' | 'step' | 'arrivedAt'>> {
  /** Which one it is; left out for a new one, or for one that its code tells. */
  id?: number;
  step: Parcel['step'] | 'arrived';
}

/** What tells which parcel a draft is about. */
export type ParcelKey = Pick<ParcelDraft, 'id' | 'title' | 'code'>;

/** A parcel, as the assistant reads it: what nobody has said is left out. */
export interface AssistantParcel extends Pick<Parcel, 'id' | 'title'> {
  step: ParcelDraft['step'];
  day?: string;
  /** The day of the week it arrives, in Italian. */
  weekday?: string;
  from?: string;
  to?: string;
  where?: string;
  keptUntil?: string;
  courier?: string;
  code?: string;
  note?: string;
}
