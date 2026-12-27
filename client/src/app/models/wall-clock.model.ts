/** What a calendar and a clock show in a place at a moment. */
export interface WallClock {
  /** The day, as `YYYY-MM-DD`. */
  day: string;
  /** The minutes since midnight, as the clock counts them. */
  minutes: number;
}
