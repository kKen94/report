import { and, desc, getColumns, lt, ne } from 'drizzle-orm';
import { forecasts, places } from '@db';
import { deps } from '@deps';
import type { Place } from '@models';

/** Reads and writes the places that were chosen. */
export class PlaceRepository {
  /**
   * @param limit - how many to give at most.
   * @returns the places, from the last one chosen, which is where the report is for.
   */
  async list(limit: number): Promise<Place[]> {
    const { chosenAt, ...place } = getColumns(places);
    return deps().database.select(place).from(places).orderBy(desc(chosenAt)).limit(limit);
  }

  /**
   * Makes a place the one the report is for. The point the person's device was at before goes away, with its forecast:
   * nobody needs to know where they have been.
   *
   * @param place - the place, chosen for the first time or again: its data are the ones given now.
   * @param chosenAt - when.
   */
  async choose(place: Place, chosenAt: Date): Promise<void> {
    const row = { ...place, chosenAt };
    await deps().database.transaction(async transaction => {
      await transaction.delete(forecasts).where(and(lt(forecasts.placeId, 0), ne(forecasts.placeId, place.id)));
      await transaction.delete(places).where(and(lt(places.id, 0), ne(places.id, place.id)));
      await transaction.insert(places).values(row).onConflictDoUpdate({ target: places.id, set: row });
    });
  }
}

/** The instance the services use. */
export const placeRepository = new PlaceRepository();
