/** What to ask of a service outside. */
export interface OutsideRequest {
  url: URL;
  /**
   * The address whose answer has given this one: the api goes on only to the same machine, or to another one of the web.
   * None when the person has written it, or the api knows it.
   */
  sentFrom?: URL;
  /** What an error calls the service, instead of its address, which can be a secret. */
  name: string;
  /** The type of the answer the api reads. */
  accept: string;
  /** The longest answer it reads, in bytes; the api's own limit when it is left out. */
  limit?: number;
  /** How long it may take, in milliseconds; the api's own limit when it is left out. */
  timeoutMs?: number;
  /** The status it answers with when what is asked for does not exist, and what to say then; none when it always does. */
  missing?: { status: number; message: string };
}
