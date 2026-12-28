import { CONSTANTS } from '@constants';
import { coarsePointOf, kilometresBetween, logger, pointIdOf } from '@helpers';
import { openMeteoIntegration, photonIntegration } from '@integrations';
import type { MapPoint, Place } from '@models';
import { placeRepository } from '@repositories';
import { weatherService } from './weather.service.ts';

/** Where the person is: every hour of the report is the one there. */
export class PlaceService {
  /**
   * Looks for places to choose from.
   *
   * @param name - the name, or how it begins.
   * @returns the places, the most likely first.
   * @throws ServiceUnavailableError when the search does not answer.
   */
  async search(name: string): Promise<Place[]> {
    return openMeteoIntegration.search(name.trim());
  }

  /**
   * @returns the place the report is for, `null` until somebody chooses it, and the ones it was for before.
   */
  async list(): Promise<{ current: Place | null; recent: Place[] }> {
    const [current = null, ...recent] = await placeRepository.list(CONSTANTS.PLACES.RECENT + 1);
    return { current, recent };
  }

  /**
   * @returns the time zone of the place the report is for: every day of it begins at midnight there. Until a place is
   * chosen it is Rome's.
   */
  async timeZone(): Promise<string> {
    const { current } = await this.list();
    return current?.timeZone ?? CONSTANTS.FIRST_TIME_ZONE;
  }

  /**
   * Writes the report for a place from now on, with its weather already read: whoever changes place wants to see that one.
   * When the weather does not come the place is changed all the same, with the last one it had there, if any.
   *
   * @param place - the place.
   * @param now - the moment of the choice.
   */
  async choose(place: Place, now = new Date()): Promise<void> {
    await placeRepository.choose(place, now);
    await weatherService.refresh(place, now);
  }

  /**
   * Writes the report for the point the person's device is at, when it is not the one it is for already: their device
   * says it again and again, and most times they have not moved.
   *
   * @param position - the point. Only about where it is gets kept, and goes outside.
   * @param now - the moment it was there.
   * @throws ServiceUnavailableError when nobody says which hour it is there: the report stays where it was.
   */
  async follow(position: MapPoint, now = new Date()): Promise<void> {
    const { NAME, STILL_KM } = CONSTANTS.PLACES.HERE;
    const point = coarsePointOf(position);
    const { current } = await this.list();
    const isStill = current !== null && current.id < 0 && kilometresBetween(current, point) < STILL_KM;
    // One that nobody could name yet is worth asking about again.
    if (isStill && current.name !== NAME) return;
    const [timeZone, name] = await Promise.all([openMeteoIntegration.timeZone(point), this.nameAt(point)]);
    await this.choose({ id: pointIdOf(point), name: name ?? NAME, area: null, ...point, timeZone }, now);
  }

  /**
   * @param point - a point.
   * @returns what the place it is in is called; `null` when nobody says, and the weather there is good all the same.
   */
  private async nameAt(point: MapPoint): Promise<string | null> {
    try {
      return await photonIntegration.nameAt(point);
    } catch (error: unknown) {
      logger.warn('The name of the place was not read', { reason: (error as Error).message });
      return null;
    }
  }
}

/** The instance the controllers and the other services use. */
export const placeService = new PlaceService();
