import { CONSTANTS } from '@constants';
import { askOutside } from '@helpers';
import { type MapPoint, type NamedThing, ServiceUnavailableError } from '@models';
import { namesAnswerSchema } from '@schemas';

/** Photon, which knows the names of OpenStreetMap: it asks for no key, and gets only a point on the map. */
export class PhotonIntegration {
  /**
   * Asks what the place a point is in is called: the town; far from the towns the nearest place that has a name, or else
   * the district.
   *
   * @param point - the point.
   * @returns the name, as the people there write it, or in English when they use other letters than these; `null` when it
   * has none, as at sea.
   * @throws ServiceUnavailableError when it does not answer, or answers something else.
   */
  async nameAt(point: MapPoint): Promise<string | null> {
    const { LETTERS, LANGUAGES, TIMEOUT_MS } = CONSTANTS.NAMES;
    const endsAt = Date.now() + TIMEOUT_MS;
    const name = await this.nameIn(point, LANGUAGES.THERE, endsAt);
    return name === null || LETTERS.test(name) ? name : this.nameIn(point, LANGUAGES.ELSEWHERE, endsAt);
  }

  /**
   * @param point - the point.
   * @param lang - the language of the name.
   * @param endsAt - when the time is over, in milliseconds since 1970: the person is waiting for the weather.
   * @returns the name; `null` when there is none.
   */
  private async nameIn(point: MapPoint, lang: string, endsAt: number): Promise<string | null> {
    const next = await this.nextTo(point, endsAt, { lang });
    if (next === undefined) return null;
    if (next.city !== undefined) return next.city;
    const { KINDS, NEAR_KM } = CONSTANTS.NAMES;
    const place = await this.nextTo(point, endsAt, { lang, osm_tag: 'place', radius: String(NEAR_KM) }, KINDS);
    return place?.name ?? next.county ?? next.state ?? null;
  }

  /**
   * @param point - the point.
   * @param endsAt - when the time is over.
   * @param query - how to look for it.
   * @param kinds - what to look for; anything, when it is left out.
   * @returns the nearest thing; nothing when there is none.
   */
  private async nextTo(
    { latitude, longitude }: MapPoint,
    endsAt: number,
    query: Record<string, string>,
    kinds: readonly string[] = [],
  ): Promise<NamedThing | undefined> {
    const url = new URL(CONSTANTS.NAMES.URL);
    const where = { lat: String(latitude), lon: String(longitude), limit: '1' };
    url.search = new URLSearchParams({ ...where, ...query }).toString();
    for (const kind of kinds) url.searchParams.append('layer', kind);
    const { MAX_BYTES: limit } = CONSTANTS.NAMES;
    const timeoutMs = Math.max(0, endsAt - Date.now());
    const answer = await askOutside({ url, name: 'Photon', accept: 'application/json', timeoutMs, limit });
    try {
      return namesAnswerSchema.parse(JSON.parse(answer)).features[0]?.properties;
    } catch (error: unknown) {
      throw new ServiceUnavailableError('Photon answered something else than what was asked', { cause: error });
    }
  }
}

/** The instance the services use. */
export const photonIntegration = new PhotonIntegration();
