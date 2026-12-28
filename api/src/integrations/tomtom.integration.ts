import { CONSTANTS } from '@constants';
import { askOutside } from '@helpers';
import {
  type Departure,
  type Drive,
  type MapPoint,
  NotFoundError,
  type OutsideRequest,
  ServiceUnavailableError,
} from '@models';
import { addressesAnswerSchema, routesAnswerSchema } from '@schemas';

/**
 * TomTom, which knows the streets and their traffic. It gets an address, or two points of the map and an hour: never the
 * title of an appointment, nor whose it is.
 */
export class TomTomIntegration {
  /**
   * Looks for an address.
   *
   * @param address - the address, as somebody wrote it.
   * @param key - the key of TomTom.
   * @param around - the point to look around; everywhere, when it is left out.
   * @returns where it is; `null` when there is no such street, or TomTom is not sure that it is this one.
   * @throws ServiceUnavailableError when it does not answer, or answers something else.
   */
  async find(address: string, key: string, around?: MapPoint): Promise<MapPoint | null> {
    const { ADDRESSES_URL, STREETS, LEAST_CONFIDENCE, AROUND_M } = CONSTANTS.DEPARTURES;
    // The address is a part of the path, where a slash would end it.
    const url = new URL(`${ADDRESSES_URL}${encodeURIComponent(address.replaceAll('/', ' '))}.json`);
    url.search = new URLSearchParams({
      key,
      limit: '1',
      ...(around && {
        lat: String(around.latitude),
        lon: String(around.longitude),
        radius: String(AROUND_M),
      }),
    }).toString();
    const [best] = (await this.ask(url, addressesAnswerSchema)).results;
    if (best === undefined || !STREETS.includes(best.type)) return null;
    const isSure = (best.matchConfidence?.score ?? 0) >= LEAST_CONFIDENCE;
    return isSure ? { latitude: best.position.lat, longitude: best.position.lon } : null;
  }

  /**
   * Asks when to leave to be somewhere on time, by car, with the traffic of that day and of that hour. When it is too late
   * for that the hour is in the past: it is counted back from how long it takes to who leaves now.
   *
   * @param drive - the two points, and when to be there.
   * @param key - the key of TomTom.
   * @returns when to leave, and how long it takes.
   * @throws NotFoundError when there is no way.
   * @throws ServiceUnavailableError when it does not answer, or answers something else.
   */
  async departure(drive: Drive, key: string): Promise<Departure> {
    const { arriveBy } = drive;
    try {
      // To the second and with its offset, as TomTom writes an hour.
      return await this.way(drive, { key, arriveAt: `${arriveBy.toISOString().slice(0, 19)}+00:00` });
    } catch (error: unknown) {
      if (!(error instanceof NotFoundError)) throw error;
      // It says the same when there is no way at all, and then there is none for who leaves now either.
      const { minutes } = await this.way(drive, { key });
      return { at: new Date(arriveBy.getTime() - minutes * CONSTANTS.MINUTE_MS), minutes };
    }
  }

  /**
   * @param drive - the two points.
   * @param when - the key of TomTom, and when to be there; left out, one leaves now.
   * @returns when one leaves, and how long it takes with the traffic.
   * @throws NotFoundError when there is no way, or not in time.
   * @throws ServiceUnavailableError when it does not answer, or answers something else.
   */
  private async way({ from, to }: Drive, when: { key: string; arriveAt?: string }): Promise<Departure> {
    const points = [from, to].map(({ latitude, longitude }) => `${latitude},${longitude}`).join(':');
    const url = new URL(`${CONSTANTS.DEPARTURES.ROUTES_URL}${points}/json`);
    url.search = new URLSearchParams({
      ...when,
      travelMode: 'car',
      traffic: 'true',
      // Without the points of the route, which nobody draws.
      routeRepresentation: 'summaryOnly',
    }).toString();
    const [{ summary }] = (await this.ask(url, routesAnswerSchema, CONSTANTS.DEPARTURES.NO_WAY)).routes;
    return { at: summary.departureTime, minutes: Math.ceil(summary.travelTimeInSeconds / 60) };
  }

  /**
   * @param url - what to ask for.
   * @param schema - the shape the answer must have.
   * @param missing - how it says that there is no such thing.
   * @returns what it says.
   * @throws NotFoundError when it says that there is no such thing.
   * @throws ServiceUnavailableError when it does not answer, or answers something else.
   */
  private async ask<Shape>(
    url: URL,
    schema: { parse(answer: unknown): Shape },
    missing?: OutsideRequest['missing'],
  ): Promise<Shape> {
    const { MAX_BYTES: limit, TIMEOUT_MS: timeoutMs } = CONSTANTS.DEPARTURES;
    const text = await askOutside({ url, name: 'TomTom', accept: 'application/json', limit, timeoutMs, missing });
    try {
      return schema.parse(JSON.parse(text));
    } catch (error: unknown) {
      throw new ServiceUnavailableError('TomTom answered something else than what was asked', { cause: error });
    }
  }
}

/** The instance the services use. */
export const tomTomIntegration = new TomTomIntegration();
