import { and, count, desc, eq, lt, ne } from 'drizzle-orm';
import { news } from '@db';
import { deps } from '@deps';
import type { NewsDay, StoryChoice } from '@models';

/** Reads and writes the news of each day. */
export class NewsRepository {
  /**
   * @returns the last day there is; `null` until the sites have been asked for the first time.
   */
  async last(): Promise<NewsDay | null> {
    const [last] = await deps().database.select().from(news).orderBy(desc(news.day)).limit(1);
    return last ?? null;
  }

  /**
   * @param day - a day, as `YYYY-MM-DD`.
   * @param sites - a digest of the list of the sites.
   * @returns whether the news of that day are there, and come from those sites.
   */
  async has(day: string, sites: string): Promise<boolean> {
    const isIt = and(eq(news.day, day), eq(news.sites, sites));
    const [found] = await deps().database.select({ days: count() }).from(news).where(isIt);
    return found?.days === 1;
  }

  /**
   * @param day - a day.
   * @returns the ids of the stories there were on the other ones.
   */
  async besides(day: string): Promise<string[]> {
    const others = await deps().database.select({ stories: news.stories }).from(news).where(ne(news.day, day));
    return others.flatMap(({ stories }) => stories.map(({ id }) => id));
  }

  /**
   * Keeps the news of a day, in place of the ones it had.
   *
   * @param newsDay - the news.
   */
  async save({ day, ...gathered }: NewsDay): Promise<void> {
    const change = { target: news.day, set: gathered };
    await deps()
      .database.insert(news)
      .values({ day, ...gathered })
      .onConflictDoUpdate(change);
  }

  /**
   * Writes which stories of a day are to read, in place of the ones chosen before.
   *
   * @param day - the day.
   * @param chosen - the stories, in order.
   */
  async choose(day: string, chosen: StoryChoice[]): Promise<void> {
    await deps().database.update(news).set({ chosen }).where(eq(news.day, day));
  }

  /**
   * Forgets the days before one.
   *
   * @param day - the first day to keep.
   */
  async forgetBefore(day: string): Promise<void> {
    await deps().database.delete(news).where(lt(news.day, day));
  }
}

/** The instance the services use. */
export const newsRepository = new NewsRepository();
