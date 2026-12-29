/** A site to read, as the person writes it. */
export interface NewsSite {
  /** What it is about, in the person's words. */
  topic: string;
  /** Its address, or the one of its feed. */
  address: string;
}

/** What the person writes about the news. */
export interface NewsSettings {
  /** The sites to read. */
  sites: NewsSite[];
  /** What they do not care about: a story with a word that begins with one of these is left out. */
  unwanted: string[];
}

/** A story, as its site gives it. */
export interface Story {
  /** Made from its address, so the same story has the same one whatever day it is read. */
  id: string;
  topic: string;
  /** The host of its address, without the `www`: `cinema.example`. */
  site: string;
  title: string;
  /** Where to read it whole. */
  link: string;
  /** What the site says of it, without its formatting; `null` when it says nothing. */
  text: string | null;
  /** The moment it came out, in ISO 8601 of Greenwich. */
  publishedAt: string;
}

/** A story to read, among the ones of the day. */
export interface StoryChoice {
  /** The one of the story. */
  id: string;
  /** What it says, in the words of who chose it; `null` for the ones of the site. */
  summary: string | null;
  /** Why the person has it; `null` when nobody has said. */
  why: string | null;
}

/** The news of a day: what the sites had in the morning, and the few to read. */
export interface NewsDay {
  /** The day, as `YYYY-MM-DD`, there where the person is. */
  day: string;
  gatheredAt: Date;
  /** A digest of what the person has written about the news: when it is something else, the day is gathered again. */
  sites: string;
  /** Every story there was, the newest first. */
  stories: Story[];
  /** The ones to read, in order. */
  chosen: StoryChoice[];
}

/** The news in the report. */
export interface News {
  /** The day they are of, as `YYYY-MM-DD`; like the moment, `null` until a site answers. */
  day: string | null;
  /** `null` until a site answers: the first time, and on the morning after a day without stories. */
  gatheredAt: Date | null;
  stories: ChosenStory[];
  /** The days before it, the last one first: their stories can still be read. */
  earlier: string[];
}

/** A story to read, whole. */
export interface ChosenStory extends Omit<Story, 'text'> {
  summary: string | null;
  why: string | null;
}

/** A story of the day, as the assistant reads it: what the site has not said is left out. */
export interface AssistantStory extends Pick<Story, 'id' | 'topic' | 'site' | 'title' | 'publishedAt'> {
  text?: string;
  /** Whether it is one of the ones to read. */
  isChosen: boolean;
}
