import { CONSTANTS } from '@constants';
import { askOutside } from '@helpers';
import { type MapPoint, ServiceUnavailableError, type StationReading } from '@models';
import { stationsAnswerSchema } from '@schemas';

/**
 * Meteo-Hub, where Agenzia ItaliaMeteo gathers what the weather stations of Italy measure: the regions', and the
 * volunteers'. It asks for no key, and gets only the corners of the stretch of map around a town.
 */
export class MeteoHubIntegration {
  /**
   * Asks for the temperatures around a point.
   *
   * @param point - the point.
   * @param now - the moment they are asked at: one that is too old says nothing of now.
   * @returns the last one of each station; none where there are no stations.
   * @throws ServiceUnavailableError when it does not answer, or answers something else.
   */
  async temperatures({ latitude, longitude }: MapPoint, now: Date): Promise<StationReading[]> {
    const { MEASURES, MAX_AGE_MS, MAX_BYTES, RADIUS_KM, DEGREE_KM, TIMEOUT_MS } = CONSTANTS.STATIONS;
    const north = RADIUS_KM / DEGREE_KM;
    const east = north / Math.cos((latitude * Math.PI) / 180);
    const url = new URL(CONSTANTS.STATIONS.URL);
    url.search = new URLSearchParams({
      q: `reftime: >=${this.momentOf(now.getTime() - MAX_AGE_MS)},<=${this.momentOf(now.getTime())};${MEASURES}`,
      latmin: (latitude - north).toFixed(3),
      latmax: (latitude + north).toFixed(3),
      lonmin: (longitude - east).toFixed(3),
      lonmax: (longitude + east).toFixed(3),
    }).toString();
    const answer = await askOutside({
      url,
      name: 'Meteo-Hub',
      accept: 'application/json',
      limit: MAX_BYTES,
      timeoutMs: TIMEOUT_MS,
    });
    return this.read(answer).flatMap(({ stat, prod }) => {
      const [last] = prod
        .flatMap(({ val }) => val)
        .flatMap(({ val, ref }) => (val === null ? [] : [{ kelvins: val, at: ref.getTime() / CONSTANTS.SECOND_MS }]))
        .sort((one, two) => two.at - one.at);
      if (last === undefined) return [];
      const temperature = last.kelvins - CONSTANTS.STATIONS.ZERO_KELVINS;
      return [{ latitude: stat.lat, longitude: stat.lon, at: last.at, temperature }];
    });
  }

  /**
   * @param at - a moment, in milliseconds since 1970.
   * @returns it as Meteo-Hub writes one, of Greenwich and to the minute: `2027-01-04 05:30`.
   */
  private momentOf(at: number): string {
    return new Date(at).toISOString().slice(0, 16).replace('T', ' ');
  }

  /**
   * @param text - the answer.
   * @returns the stations it speaks of.
   * @throws ServiceUnavailableError when it has another shape: it says which field, never the whole answer.
   */
  private read(text: string): (typeof stationsAnswerSchema)['_output']['data'] {
    try {
      return stationsAnswerSchema.parse(JSON.parse(text)).data;
    } catch (error: unknown) {
      throw new ServiceUnavailableError('Meteo-Hub answered something else than what was asked', { cause: error });
    }
  }
}

/** The instance the services use. */
export const meteoHubIntegration = new MeteoHubIntegration();
