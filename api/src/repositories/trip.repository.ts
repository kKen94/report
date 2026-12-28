import { and, asc, eq, getColumns, gte, sql } from 'drizzle-orm';
import { trips } from '@db';
import { deps } from '@deps';
import type { NewTrip, Trip } from '@models';

/** Reads and writes the trips. */
export class TripRepository {
  /**
   * @param today - the day it is, as `YYYY-MM-DD`.
   * @returns the trips that are not over, the nearest first.
   */
  async list(today: string): Promise<Trip[]> {
    return deps()
      .database.select(this.columns())
      .from(trips)
      .where(gte(trips.lastDay, today))
      .orderBy(asc(trips.firstDay), asc(trips.id));
  }

  /**
   * Adds a trip, unless there is already one with the same name, whatever its capitals, and the same first day. One
   * change at a time writes here, so the same call made twice at once adds one.
   *
   * @param trip - the trip, already checked by the service.
   * @returns the trip that is there now, and whether it is the new one.
   */
  async add(trip: NewTrip): Promise<{ trip: Trip; isNew: boolean }> {
    return deps().database.transaction(async tx => {
      await tx.execute(sql`lock table ${trips} in share row exclusive mode`);
      const [there] = await tx
        .select(this.columns())
        .from(trips)
        .where(and(eq(sql`lower(${trips.name})`, sql`lower(${trip.name})`), eq(trips.firstDay, trip.firstDay)));
      if (there) return { trip: there, isNew: false };
      const [added] = await tx.insert(trips).values(trip).returning(this.columns());
      return { trip: added as Trip, isNew: true };
    });
  }

  /**
   * Changes a trip. A second change of the same one waits, and finds what the first has written.
   *
   * @param id - the trip.
   * @param changed - says how it is to be, from how it is; when it throws, nothing changes.
   * @returns the trip as it is now; `null` when there is none with that id.
   */
  async change(id: number, changed: (held: Trip) => NewTrip): Promise<Trip | null> {
    return deps().database.transaction(async tx => {
      const [held] = await tx.select(this.columns()).from(trips).where(eq(trips.id, id)).for('update');
      if (held === undefined) return null;
      const [saved] = await tx.update(trips).set(changed(held)).where(eq(trips.id, id)).returning(this.columns());
      return saved as Trip;
    });
  }

  /**
   * Takes a trip out.
   *
   * @param id - the trip.
   * @returns the trip that was there; `null` when there is none with that id.
   */
  async remove(id: number): Promise<Trip | null> {
    const [removed] = await deps().database.delete(trips).where(eq(trips.id, id)).returning(this.columns());
    return removed ?? null;
  }

  /**
   * @returns the columns a trip is made of: all but when it was written.
   */
  private columns(): Omit<ReturnType<typeof getColumns<typeof trips>>, 'createdAt'> {
    const { createdAt: _createdAt, ...columns } = getColumns(trips);
    return columns;
  }
}

/** The instance the services use. */
export const tripRepository = new TripRepository();
