import { eq } from 'drizzle-orm';
import { forecasts } from '@db';
import { deps } from '@deps';
import type { SavedForecast } from '@models';

/** Reads and writes the last forecast of each place. */
export class ForecastRepository {
  /**
   * @param placeId - the place.
   * @returns its last forecast; `null` when it never had one.
   */
  async find(placeId: number): Promise<SavedForecast | null> {
    const [saved] = await deps()
      .database.select({ readAt: forecasts.readAt, forecast: forecasts.forecast })
      .from(forecasts)
      .where(eq(forecasts.placeId, placeId));
    return saved ?? null;
  }

  /**
   * Keeps a forecast in place of the one before.
   *
   * @param placeId - the place, one of those that were chosen.
   * @param saved - the forecast, with when it was read.
   */
  async save(placeId: number, saved: SavedForecast): Promise<void> {
    await deps()
      .database.insert(forecasts)
      .values({ placeId, ...saved })
      .onConflictDoUpdate({ target: forecasts.placeId, set: saved });
  }
}

/** The instance the services use. */
export const forecastRepository = new ForecastRepository();
