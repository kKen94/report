import type { Loadable } from './loadable.model';
import type { Story } from './news.model';
import type { Sentence } from './report.model';
import type { StripDay } from './rows.model';
import type { TileWords } from './tile-words.model';

/** The page of the news, ready to be drawn. */
export interface NewsPage {
  words: Sentence;
  /** Whether each story of the day has been read, in order. */
  read: readonly boolean[];
  /** The stories the person looks at; nothing when no site is connected. */
  shelf: NewsShelf | undefined;
}

/** Some stories to look at: the ones of a day, or the ones the person has saved. */
export interface NewsShelf {
  /** What it is of: a day, as `YYYY-MM-DD`; nothing for the saved ones. */
  day: string | undefined;
  title: string;
  /** The days there are, the last one first; none when there is only one. */
  days: readonly StripDay[];
  /** How many stories are saved. */
  savedCount: number;
  /** What to say over the stories; nothing when their title is enough. */
  note: string | undefined;
  /** The stories, in order; nothing until they arrive. */
  stories: readonly StoryRow[] | undefined;
  /** What to say when there are none, and why. */
  empty: string;
  /** How they were chosen, when nobody did. */
  rule: string | undefined;
}

/** What the person has opened in place of the stories of the day, with what the api says of it. */
export interface OpenShelf {
  /** A day gone by, as `YYYY-MM-DD`, or the saved stories, which have a name of their own (NEWS.SAVED). */
  name: string;
  list: Loadable<readonly Story[]>;
}

/** A story, as a list shows it. */
export interface StoryRow extends Story {
  /** Its topic and, when it is not of the day it is read on, when it came out. */
  about: string;
  isRead: boolean;
  isSaved: boolean;
}

/** The tile of the news, on the page of the day: its words are the story to read first. */
export interface NewsTile extends TileWords {
  /** That story, by its id; nothing when none is left. */
  story: string | undefined;
  /** Whether each story has been read, in order. */
  read: readonly boolean[];
}
