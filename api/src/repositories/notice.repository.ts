import { and, eq, sql } from 'drizzle-orm';
import { noticeKeys, noticeSubscriptions } from '@db';
import { deps } from '@deps';
import type { NoticeKeys, NoticeSubscription } from '@models';

/** Reads and writes the browsers that want the morning notice, and the keys the notices are signed with. */
export class NoticeRepository {
  /**
   * Gives the pair of keys, which is one forever: the browsers take the notices from that alone.
   *
   * @param make - makes a pair, for the first time.
   * @returns the pair that is kept.
   */
  async keys(make: () => NoticeKeys): Promise<NoticeKeys> {
    const read = async (): Promise<NoticeKeys | undefined> => {
      const { publicKey, privateKey } = noticeKeys;
      const [keys] = await deps().database.select({ publicKey, privateKey }).from(noticeKeys);
      return keys;
    };
    const kept = await read();
    if (kept) return kept;
    // Two first requests at once make two pairs, and the first one written is the one both read.
    await deps().database.insert(noticeKeys).values(make()).onConflictDoNothing();
    return (await read()) as NoticeKeys;
  }

  /**
   * @returns the browsers that want the notice.
   */
  async list(): Promise<NoticeSubscription[]> {
    return deps().database.select().from(noticeSubscriptions);
  }

  /**
   * Keeps a browser, or what it says now when it is already there.
   *
   * @param subscription - its address, its keys, and when it wants the notice.
   */
  async save(subscription: NoticeSubscription): Promise<void> {
    await deps()
      .database.insert(noticeSubscriptions)
      .values(subscription)
      .onConflictDoUpdate({ target: noticeSubscriptions.endpoint, set: subscription });
  }

  /**
   * Forgets a browser.
   *
   * @param endpoint - its address; when it is not there, nothing changes.
   */
  async remove(endpoint: string): Promise<void> {
    await deps().database.delete(noticeSubscriptions).where(eq(noticeSubscriptions.endpoint, endpoint));
  }

  /**
   * Says that a browser has had the notice of a day, before it is sent: if the api stops in the middle, a notice that
   * does not come is better than one that comes again every minute.
   *
   * @param endpoint - the browser.
   * @param day - the day, as `YYYY-MM-DD`; `null` to take it back, when the notice did not leave.
   * @returns whether it was not said already.
   */
  async markSent(endpoint: string, day: string | null): Promise<boolean> {
    const marked = await deps()
      .database.update(noticeSubscriptions)
      .set({ sentDay: day })
      .where(
        and(
          eq(noticeSubscriptions.endpoint, endpoint),
          sql`${noticeSubscriptions.sentDay} is distinct from ${day}::date`,
        ),
      )
      .returning({ endpoint: noticeSubscriptions.endpoint });
    return marked.length > 0;
  }
}

/** The instance the services use. */
export const noticeRepository = new NoticeRepository();
