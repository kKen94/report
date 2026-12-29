import { and, desc, eq, isNotNull, isNull, lt } from 'drizzle-orm';
import { savedStories } from '@db';
import { deps } from '@deps';
import type { ChosenStory } from '@models';

/** Reads and writes the stories the person has saved. */
export class SavedStoryRepository {
  /**
   * @returns the stories that are saved, the last one saved first.
   */
  async list(): Promise<ChosenStory[]> {
    const rows = await deps()
      .database.select({ story: savedStories.story })
      .from(savedStories)
      .where(isNull(savedStories.removedAt))
      .orderBy(desc(savedStories.savedAt), savedStories.id);
    return rows.map(({ story }) => story);
  }

  /**
   * Saves a story, beside the others.
   *
   * @param story - the story.
   * @param savedAt - when it was saved; one that was saved already keeps its own moment.
   */
  async save(story: ChosenStory, savedAt: Date): Promise<void> {
    await deps().database.insert(savedStories).values({ id: story.id, story, savedAt }).onConflictDoNothing();
  }

  /**
   * Takes a story off, or puts back one that was taken off.
   *
   * @param id - the story.
   * @param removedAt - when it was taken off; `null` to put it back.
   * @returns whether it is there, saved or taken off.
   */
  async setRemoved(id: string, removedAt: Date | null): Promise<boolean> {
    const changed = await deps()
      .database.update(savedStories)
      .set({ removedAt })
      .where(eq(savedStories.id, id))
      .returning({ id: savedStories.id });
    return changed.length > 0;
  }

  /**
   * Forgets the stories taken off long ago.
   *
   * @param before - the moment they were taken off before.
   */
  async forget(before: Date): Promise<void> {
    await deps()
      .database.delete(savedStories)
      .where(and(isNotNull(savedStories.removedAt), lt(savedStories.removedAt, before)));
  }
}

/** The instance the services use. */
export const savedStoryRepository = new SavedStoryRepository();
