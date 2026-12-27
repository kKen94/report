/** What the browser keeps of the morning notice the api was asked for. */
export interface KeptNotice {
  /** The address the api writes to. */
  endpoint: string;
  /** When it arrives, as `HH:MM`. */
  time: string;
}
