import { and, asc, desc, eq, getColumns, gte, isNull, lt, or, sql } from 'drizzle-orm';
import { parcels } from '@db';
import { deps } from '@deps';
import type { NewParcel, Parcel, ParcelKey } from '@models';

/** Reads and writes the parcels. */
export class ParcelRepository {
  /**
   * @param arrivedSince - from when on the ones that have arrived are given too.
   * @returns the ones on their way and those arrived since then: the nearest first, and last the ones with no day.
   */
  async list(arrivedSince: Date): Promise<Parcel[]> {
    return deps()
      .database.select(this.columns())
      .from(parcels)
      .where(or(isNull(parcels.arrivedAt), gte(parcels.arrivedAt, arrivedSince)))
      .orderBy(sql`coalesce(${parcels.keptUntil}, ${parcels.day}) asc nulls last`, asc(parcels.id));
  }

  /**
   * Writes a parcel over the one that is there, or beside the others. One change at a time writes here, from reading the
   * one that is there on, so of two made at once none is lost.
   *
   * @param key - what tells which one it is.
   * @param written - makes the parcel to write from the one that is there, `null` when there is none; what it throws
   * leaves everything as it was.
   * @returns the parcel as it is now.
   */
  async save(key: ParcelKey, written: (there: Parcel | null) => NewParcel): Promise<Parcel> {
    return deps().database.transaction(async tx => {
      await tx.execute(sql`lock table ${parcels} in share row exclusive mode`);
      const [there] = await tx
        .select(this.columns())
        .from(parcels)
        .where(this.isTheOne(key))
        .orderBy(desc(sql`${parcels.code} is not distinct from ${key.code ?? null}::text`), asc(parcels.id))
        .limit(1);
      const parcel = written(there ?? null);
      const [saved] =
        there === undefined
          ? await tx.insert(parcels).values(parcel).returning(this.columns())
          : await tx.update(parcels).set(parcel).where(eq(parcels.id, there.id)).returning(this.columns());
      return saved as Parcel;
    });
  }

  /**
   * Says when a parcel arrived.
   *
   * @param id - the parcel.
   * @param arrivedAt - when; `null` when it has not.
   * @returns the parcel as it is now; `null` when there is none with that id.
   */
  async setArrived(id: number, arrivedAt: Date | null): Promise<Parcel | null> {
    const [changed] = await deps()
      .database.update(parcels)
      .set({ arrivedAt })
      .where(eq(parcels.id, id))
      .returning(this.columns());
    return changed ?? null;
  }

  /**
   * Forgets the parcels that arrived long ago.
   *
   * @param before - the moment they arrived before.
   */
  async forget(before: Date): Promise<void> {
    await deps().database.delete(parcels).where(lt(parcels.arrivedAt, before));
  }

  /**
   * @param key - what tells which parcel it is.
   * @returns the condition for it: the id when it is given; or the same code, arrived or not; or the same title, whatever
   * its capitals, of one on its way, when one of the two has no code to tell them apart.
   */
  private isTheOne({ id, title, code = null }: ParcelKey): ReturnType<typeof or> {
    if (id !== undefined) return eq(parcels.id, id);
    const sameTitle = and(eq(sql`lower(${parcels.title})`, sql`lower(${title})`), isNull(parcels.arrivedAt));
    return code === null ? sameTitle : or(eq(parcels.code, code), and(sameTitle, isNull(parcels.code)));
  }

  /**
   * @returns the columns a parcel is made of: all but when it was written.
   */
  private columns(): Omit<ReturnType<typeof getColumns<typeof parcels>>, 'createdAt'> {
    const { createdAt: _createdAt, ...columns } = getColumns(parcels);
    return columns;
  }
}

/** The instance the services use. */
export const parcelRepository = new ParcelRepository();
