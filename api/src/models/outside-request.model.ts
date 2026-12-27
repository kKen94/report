/** What to ask of a service outside. */
export interface OutsideRequest {
  url: URL;
  /** What an error calls the service, instead of its address, which can be a secret. */
  name: string;
  /** The type of the answer the api reads. */
  accept: string;
}
