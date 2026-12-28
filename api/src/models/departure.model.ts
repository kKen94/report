import type { MapPoint } from './station.model.ts';

/** What it takes to say when to leave, from a file on the server. */
export interface DepartureSettings {
  /** The key of TomTom. A secret: never logged, never sent back. */
  key: string;
  /** The address one leaves from, as they wrote it: a private thing, which TomTom alone gets. */
  home: string;
}

/** When to leave for an appointment, to be there on time. */
export interface Departure {
  at: Date;
  /** How long it takes by car with the traffic of that hour, in minutes. */
  minutes: number;
}

/** An appointment to go to: from home, or from the one before it. */
export interface Errand {
  /** What tells it from the others: when it is, and where. */
  key: string;
  /** The addresses, as the calendar writes them; `null` to leave from home. */
  from: string | null;
  to: string;
  /** When to be there, with the time it takes to park and reach the door already taken off. */
  arriveBy: Date;
}

/** A way by car, from a point to another one. */
export interface Drive {
  from: MapPoint;
  to: MapPoint;
  arriveBy: Date;
}
