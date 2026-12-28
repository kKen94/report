import type { NoticeWishes } from './notice-wishes.model';

/** What the browser keeps of the notices the api was asked for. */
export interface KeptNotice extends NoticeWishes {
  /** The address the api writes to. */
  endpoint: string;
}
