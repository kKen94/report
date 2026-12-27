import { logger, weatherOf } from '@helpers';
import { openMeteoIntegration } from '@integrations';
import type { Place, Weather } from '@models';
import { forecastRepository } from '@repositories';

/** The weather of a place: the last forecast that came, which stays, with its age, when the next one does not. */
export class WeatherService {
  /**
   * Reads the weather that is kept.
   *
   * @param place - the place.
   * @param now - the moment it is read at: what is about days gone by is left out.
   * @returns the weather; `null` when there is none, or it says nothing of today any more.
   */
  async read(place: Place, now: Date): Promise<Weather | null> {
    const saved = await forecastRepository.find(place.id);
    return saved === null ? null : weatherOf(saved, place.timeZone, now);
  }

  /**
   * Asks for a new forecast, and keeps it. When it does not come, the one before stays.
   *
   * @param place - the place.
   * @param now - the moment of the request.
   * @returns whether it came.
   */
  async refresh(place: Place, now = new Date()): Promise<boolean> {
    try {
      const forecast = await openMeteoIntegration.forecast(place);
      await forecastRepository.save(place.id, { readAt: now, forecast });
      return true;
    } catch (error: unknown) {
      logger.warn('The weather was not refreshed', { reason: (error as Error).message });
      return false;
    }
  }
}

/** The instance the other services use. */
export const weatherService = new WeatherService();
