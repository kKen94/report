/** The news of the day: a few stories, so they can be finished. */
export interface News {
  /** The day they are of, as `YYYY-MM-DD`; nothing until a site has something to read. */
  day: string | undefined;
  /** When the sites were asked for what they had; nothing until the first time. */
  gatheredAt: number | undefined;
  /** In the order to read them. */
  stories: readonly Story[];
  /** The days before it, the last one first: their stories can still be read. */
  earlier: readonly string[];
}

/** A story to read. */
export interface Story {
  id: string;
  /** What its site is about. */
  topic: string;
  site: string;
  title: string;
  /** Where to read it whole. */
  link: string;
  /** When it came out; nothing in a report that a phone kept from an older release. */
  publishedAt: number | undefined;
  /** What it says, in a few lines. */
  summary?: string | undefined;
  /** Why the person has it; only when the assistant has chosen it. */
  why?: string | undefined;
}
