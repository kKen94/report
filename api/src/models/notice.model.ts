/** Where a browser gets its notices, and the keys to write to it alone, as it gives them. */
export interface NoticeAddress {
  /** Its address on its maker's server: who has it, with the api's key, can write to that browser. Never logged. */
  endpoint: string;
  p256dh: string;
  auth: string;
}

/** What the person has asked for on a browser. */
export interface NoticeWishes {
  /** When they want the morning notice, there where they are: `07:30`; `null` when they do not want it. */
  time: string | null;
  /** Whether they want one when it is nearly time to leave for an appointment. */
  departures: boolean;
}

/** A browser that wants the notices. */
export interface NoticeSubscription extends NoticeAddress, NoticeWishes {
  /** The last day it had the morning one, as `YYYY-MM-DD`; `null` before the first. */
  sentDay: string | null;
  /** The appointments ahead it was told to leave for already, each by its hour and its address. */
  told: string[];
}

/** What the api says of its notices to a browser that may ask for them. */
export interface NoticeOffer {
  /** The public half of its keys. */
  publicKey: string;
  /** Whether it knows when to leave for the appointments. */
  departures: boolean;
}

/** How a notice travels. */
export interface NoticeDelivery {
  /** For how long the browser's maker keeps trying, in milliseconds: after that nobody needs it any more. */
  lastsMs: number;
  /** `high` when it cannot wait for a phone that is saving its battery (RFC 8030). */
  urgency: 'normal' | 'high';
}

/** The pair of keys the api signs the notices with (VAPID, RFC 8292): the browsers take them from nobody else. */
export interface NoticeKeys {
  publicKey: string;
  privateKey: string;
}

/** What a notice says, in the shape Angular's service worker shows by itself. */
export interface NoticePayload {
  notification: {
    title: string;
    body: string;
    icon: string;
    /** The notice of a day takes the place of the one before, and so does the one that says when to leave. */
    tag: string;
    /** Whether the one that takes that place is told as a new one: without it a browser changes the old one in silence. */
    renotify: true;
    data: { onActionClick: { default: { operation: 'navigateLastFocusedOrOpen'; url: string } } };
  };
}
