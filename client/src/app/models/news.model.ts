/** The news of the day: a few stories, so they can be finished. */
export interface News {
  /** When the sites were asked for what they had; nothing until the first time. */
  gatheredAt: number | undefined;
  /** In the order to read them. */
  stories: readonly Story[];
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
  /** What it says, in a few lines. */
  summary?: string | undefined;
  /** Why the person has it; only when the assistant has chosen it. */
  why?: string | undefined;
}
