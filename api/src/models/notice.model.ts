/** Where a browser gets its notices, and the keys to write to it alone, as it gives them. */
export interface NoticeAddress {
  /** Its address on its maker's server: who has it, with the api's key, can write to that browser. Never logged. */
  endpoint: string;
  p256dh: string;
  auth: string;
}

/** A browser that wants the morning notice. */
export interface NoticeSubscription extends NoticeAddress {
  /** When it wants it, there where the person is: `07:30`. */
  time: string;
  /** The last day it had one, as `YYYY-MM-DD`; `null` before the first. */
  sentDay: string | null;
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
    /** The notice of a day takes the place of the one before. */
    tag: string;
    data: { onActionClick: { default: { operation: 'navigateLastFocusedOrOpen'; url: string } } };
  };
}
