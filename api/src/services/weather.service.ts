import { CONSTANTS } from '@constants';
import { correctionOf, logger, nearestOf, weatherOf } from '@helpers';
import { meteoHubIntegration, openMeteoIntegration } from '@integrations';
import type { Correction, Place, Weather } from '@models';
import { forecastRepository } from '@repositories';

/**
 * The weather of a place: the last forecast that came, which stays, with its age, when the next one does not. Where the
 * person is, the weather stations around put its temperatures right.
 */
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
   * Asks for a new forecast of the place the person is in, and for how far off it is at the stations around, and keeps
   * them. When the forecast does not come, the one before stays.
   *
   * @param place - the place.
   * @param now - the moment of the request.
   * @returns whether it came.
   */
  async refresh(place: Place, now = new Date()): Promise<boolean> {
    return this.renew(place, now, this.correction(place, now));
  }

  /**
   * The same for a place the person is not in yet: what its stations measure now says nothing of the days they will
   * spend there, so nobody asks for it.
   *
   * @param place - the place.
   * @param now - the moment of the request.
   * @returns whether it came.
   */
  async refreshAhead(place: Place, now: Date): Promise<boolean> {
    return this.renew(place, now, Promise.resolve(undefined));
  }

  /**
   * @param place - the place.
   * @param now - the moment of the request.
   * @param asked - the correction, which is being asked for at the same time.
   * @returns whether the forecast came.
   */
  private async renew(place: Place, now: Date, asked: Promise<Correction | undefined>): Promise<boolean> {
    try {
      const [forecast, correction] = await Promise.all([openMeteoIntegration.forecast(place), asked]);
      await forecastRepository.save(place.id, { readAt: now, forecast: { ...forecast, correction } });
      return true;
    } catch (error: unknown) {
      logger.warn('The weather was not refreshed', { reason: (error as Error).message });
      return false;
    }
  }

  /**
   * Asks the stations around a place how far off its forecast is. When they do not answer, the last correction is still
   * good for a while: the forecast it was made for is much the same, and it fades by itself.
   *
   * @param place - the place.
   * @param now - the moment of the request.
   * @returns the correction; nothing where there are no stations, or too few.
   */
  private async correction(place: Place, now: Date): Promise<Correction | undefined> {
    const { AREA, FEWEST, LASTS_MS } = CONSTANTS.STATIONS;
    const { latitude, longitude } = place;
    if (latitude < AREA.SOUTH || latitude > AREA.NORTH || longitude < AREA.WEST || longitude > AREA.EAST) return;
    try {
      const readings = nearestOf(place, await meteoHubIntegration.temperatures(place, now));
      if (readings.length < FEWEST) return undefined;
      const [here, ...there] = await openMeteoIntegration.temperatures([place, ...readings]);
      return here && correctionOf(place, here, readings, there);
    } catch (error: unknown) {
      logger.warn('The weather stations were not read', { reason: (error as Error).message });
      const last = (await forecastRepository.find(place.id))?.forecast.correction;
      return last && now.getTime() - last.at * CONSTANTS.SECOND_MS <= LASTS_MS ? last : undefined;
    }
  }
}

/** The instance the other services use. */
export const weatherService = new WeatherService();
