import type { ReportAnswer } from './report-answer.type';

/** What the browser keeps, to show without a network and to send when there is one. */
export interface KeptReport {
  /** The last report that arrived, as the api wrote it. */
  answer?: ReportAnswer;
  /** Whether each deadline is done, by its id, where the api does not know it yet. */
  unsent: Readonly<Record<number, boolean>>;
  /** The same for the parcels: whether each has arrived. */
  arrived: Readonly<Record<number, boolean>>;
  /** The same for the stories of the news: whether each is saved. */
  saved: Readonly<Record<string, boolean>>;
}
