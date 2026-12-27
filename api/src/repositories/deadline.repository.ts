import { and, asc, eq, getColumns, gte, isNull, or, sql } from 'drizzle-orm';
import { deadlines } from '@db';
import { deps } from '@deps';
import type { Deadline, DeadlineChanges, NewDeadline } from '@models';

/** Reads and writes the deadlines. */
export class DeadlineRepository {
  /**
   * @param doneSince - from when on the ones done are given too.
   * @returns the ones to do and those done since then, the nearest first.
   */
  async list(doneSince: Date): Promise<Deadline[]> {
    return deps()
      .database.select(this.columns())
      .from(deadlines)
      .where(or(isNull(deadlines.doneAt), gte(deadlines.doneAt, doneSince)))
      .orderBy(asc(deadlines.day), asc(deadlines.id));
  }

  /**
   * Adds a deadline, or gives back the one to do that is already there with the same title, whatever its capitals, and
   * the same day: with the note of the new one, if it has any. One change at a time writes here, so the same call made
   * twice at once adds one.
   *
   * @param deadline - what to do, already checked by the service.
   * @returns the deadline.
   */
  async add(deadline: NewDeadline): Promise<Deadline> {
    return deps().database.transaction(async tx => {
      await tx.execute(sql`lock table ${deadlines} in share row exclusive mode`);
      const same = and(
        eq(sql`lower(${deadlines.title})`, sql`lower(${deadline.title})`),
        eq(deadlines.day, deadline.day),
        isNull(deadlines.doneAt),
      );
      const [there] = await tx
        .update(deadlines)
        .set({ note: sql`coalesce(${deadline.note}::text, ${deadlines.note})` })
        .where(same)
        .returning(this.columns());
      if (there) return there;
      const [added] = await tx.insert(deadlines).values(deadline).returning(this.columns());
      return added as Deadline;
    });
  }

  /**
   * Changes a deadline.
   *
   * @param id - the deadline.
   * @param changes - the fields to write; one left out stays as it is.
   * @returns the deadline as it is now; `null` when there is none with that id.
   */
  async change(id: number, changes: DeadlineChanges & { doneAt?: Date | null }): Promise<Deadline | null> {
    // Drizzle refuses an update that writes nothing: writing the id again changes nothing, and gives the row back.
    const fields = Object.values(changes).some(value => value !== undefined)
      ? changes
      : { title: sql`${deadlines.title}` };
    const [changed] = await deps()
      .database.update(deadlines)
      .set(fields)
      .where(eq(deadlines.id, id))
      .returning(this.columns());
    return changed ?? null;
  }

  /**
   * Takes a deadline out.
   *
   * @param id - the deadline.
   * @returns the deadline that was there; `null` when there is none with that id.
   */
  async remove(id: number): Promise<Deadline | null> {
    const [removed] = await deps().database.delete(deadlines).where(eq(deadlines.id, id)).returning(this.columns());
    return removed ?? null;
  }

  /**
   * @returns the columns a deadline is made of: all but when it was written.
   */
  private columns(): Omit<ReturnType<typeof getColumns<typeof deadlines>>, 'createdAt'> {
    const { createdAt: _createdAt, ...columns } = getColumns(deadlines);
    return columns;
  }
}

/** The instance the services use. */
export const deadlineRepository = new DeadlineRepository();
