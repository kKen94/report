/** What the api says before it is asked for the notices. */
export interface NoticeOffer {
  /** The public half of its keys, which the browser wants to know who will write to it. */
  publicKey: string;
  /** Whether it knows when to leave for the appointments, and so has a notice for that too. */
  departures: boolean;
}
