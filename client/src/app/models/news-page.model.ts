import type { Story } from './news.model';
import type { Sentence } from './report.model';

/** The page of the news, ready to be drawn. */
export interface NewsPage {
  words: Sentence;
  /** Whether each story has been read, in order. */
  read: readonly boolean[];
  /** The stories; nothing when there are none to read. */
  list: { title: string; note: string; stories: readonly StoryRow[] } | undefined;
  /** Whether there are sites to read. */
  isConnected: boolean;
}

/** A story, as the list shows it. */
interface StoryRow extends Story {
  isRead: boolean;
}

/** The tile of the news, on the page of the day. */
export interface NewsTile {
  line: string;
  /** Whether each story has been read, in order. */
  read: readonly boolean[];
}
