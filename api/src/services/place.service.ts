import { CONSTANTS } from '@constants';
import { openMeteoIntegration } from '@integrations';
import type { Place } from '@models';
import { placeRepository } from '@repositories';
import { kitchenService } from './kitchen.service.ts';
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
   * When the weather does not come the place is changed all the same, with the last one it had there, if any. menu is
   * asked too: the day there can be another one.
   *
   * @param place - the place.
   * @param now - the moment of the choice.
   */
  async choose(place: Place, now = new Date()): Promise<void> {
    await placeRepository.choose(place, now);
    await Promise.all([weatherService.refresh(place, now), kitchenService.refresh(place.timeZone, now)]);
  }
}

/** The instance the controllers and the other services use. */
export const placeService = new PlaceService();
