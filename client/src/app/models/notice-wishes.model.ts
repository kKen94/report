/** Which notices the person wants on this device. */
export interface NoticeWishes {
  /** When the morning one arrives, as `HH:MM`; `null` when it is not wanted. */
  time: string | null;
  /** Whether one says when it is time to leave for an appointment. */
  departures: boolean;
}
