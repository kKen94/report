import { CONSTANTS } from '@constants';
import { askOutside } from '@helpers';
import {
  type Forecast,
  type FoundPlace,
  type MapPoint,
  NotFoundError,
  type Place,
  type PointForecast,
  ServiceUnavailableError,
} from '@models';
import {
  forecastAnswerSchema,
  placeAnswerSchema,
  placesAnswerSchema,
  pointsAnswerSchema,
  zoneAnswerSchema,
} from '@schemas';

/**
 * Open-Meteo: the weather forecasts, and the places by their name. It asks for no key, and gets only the point on the map
 * or the name that is looked for.
 *
 * Golden example of an integration: the one place that knows how a service outside is asked and how it answers. What
 * comes back is checked, and leaves in a shape of the api's own, so a change on their side stops here with an error that
 * says so.
 */
export class OpenMeteoIntegration {
  /**
   * Asks for the weather of a place.
   *
   * @param place - the place.
   * @returns the reading of the moment, the hours and the days, from the midnight today began at there.
   * @throws ServiceUnavailableError when it does not answer, or answers something else.
   */
  async forecast({ latitude, longitude, timeZone }: Place): Promise<Forecast> {
    const asked = forecastAnswerSchema.shape;
    const url = new URL(CONSTANTS.WEATHER.FORECAST_URL);
    url.search = new URLSearchParams({
      latitude: String(latitude),
      longitude: String(longitude),
      timezone: timeZone,
      timeformat: 'unixtime',
      forecast_days: String(CONSTANTS.WEATHER.DAYS),
      current: this.measuresOf(asked.current),
      hourly: this.measuresOf(asked.hourly),
      daily: this.measuresOf(asked.daily),
    }).toString();
    const { current, hourly, daily } = this.read(
      await askOutside({ url, name: 'Open-Meteo', accept: 'application/json' }),
      forecastAnswerSchema,
    );
    return {
      current: {
        at: current.time,
        code: current.weather_code,
        clouds: current.cloud_cover,
        temperature: current.temperature_2m,
        feels: current.apparent_temperature,
        humidity: current.relative_humidity_2m,
        wind: current.wind_speed_10m,
        windFrom: current.wind_direction_10m,
      },
      hours: hourly.time.map((at, index) => ({
        at,
        code: hourly.weather_code[index] ?? null,
        clouds: hourly.cloud_cover[index] ?? null,
        temperature: hourly.temperature_2m[index] ?? null,
        feels: hourly.apparent_temperature[index] ?? null,
        humidity: hourly.relative_humidity_2m[index] ?? null,
        wind: hourly.wind_speed_10m[index] ?? null,
        windFrom: hourly.wind_direction_10m[index] ?? null,
        chance: hourly.precipitation_probability[index] ?? null,
        rain: hourly.precipitation[index] ?? null,
        snow: hourly.snowfall[index] ?? null,
        gusts: hourly.wind_gusts_10m[index] ?? null,
        uv: hourly.uv_index[index] ?? null,
      })),
      days: daily.time.map((at, index) => ({
        at,
        low: daily.temperature_2m_min[index] ?? null,
        high: daily.temperature_2m_max[index] ?? null,
        sunrise: daily.sunrise[index] ?? null,
        sunset: daily.sunset[index] ?? null,
        daylight: daily.daylight_duration[index] ?? null,
      })),
    };
  }

  /**
   * Asks for the temperatures at some points, in the hours around now.
   *
   * @param points - the points, two at least: of a single one it answers in another shape.
   * @returns what it says of each, in the same order.
   * @throws ServiceUnavailableError when it does not answer, or answers something else.
   */
  async temperatures(points: readonly MapPoint[]): Promise<PointForecast[]> {
    const { HOURS, TIMEOUT_MS } = CONSTANTS.STATIONS;
    const url = new URL(CONSTANTS.WEATHER.FORECAST_URL);
    url.search = new URLSearchParams({
      latitude: points.map(({ latitude }) => latitude).join(','),
      longitude: points.map(({ longitude }) => longitude).join(','),
      timeformat: 'unixtime',
      past_hours: String(HOURS.PAST),
      forecast_hours: String(HOURS.NEXT),
      hourly: 'temperature_2m',
    }).toString();
    const answer = await askOutside({ url, name: 'Open-Meteo', accept: 'application/json', timeoutMs: TIMEOUT_MS });
    return this.read(answer, pointsAnswerSchema).map(({ elevation, hourly }) => ({
      elevation,
      hours: hourly.time.map((at, index) => ({ at, temperature: hourly.temperature_2m[index] ?? null })),
    }));
  }

  /**
   * Asks which hour is kept at a point: nothing else is asked for, and it answers with it all the same.
   *
   * @param point - the point.
   * @returns the IANA name of the time zone; at sea it is one of whole hours, such as `Etc/GMT+2`.
   * @throws ServiceUnavailableError when it does not answer, or answers something else.
   */
  async timeZone({ latitude, longitude }: MapPoint): Promise<string> {
    const url = new URL(CONSTANTS.WEATHER.FORECAST_URL);
    const where = { latitude: String(latitude), longitude: String(longitude) };
    url.search = new URLSearchParams({ ...where, timezone: 'auto' }).toString();
    return this.read(await askOutside({ url, name: 'Open-Meteo', accept: 'application/json' }), zoneAnswerSchema)
      .timezone;
  }

  /**
   * Looks for the places of a name, or that begin with it.
   *
   * @param name - the name.
   * @returns the places, the most likely first, without the countries and the regions; none when nothing has that name.
   * @throws ServiceUnavailableError when it does not answer, or answers something else.
   */
  async search(name: string): Promise<Place[]> {
    const url = new URL(CONSTANTS.WEATHER.SEARCH_URL);
    const count = String(CONSTANTS.PLACES.FOUND);
    url.search = new URLSearchParams({ name, count, language: 'it', format: 'json' }).toString();
    const { results } = this.read(
      await askOutside({ url, name: 'Open-Meteo', accept: 'application/json' }),
      placesAnswerSchema,
    );
    const seen = new Set<string>();
    return results.flatMap(found => {
      if (CONSTANTS.PLACES.AREAS.test(found.feature_code ?? '')) return [];
      const place = this.placeOf(found);
      if (place === null) return [];
      const label = `${place.name}, ${place.area ?? ''}`;
      // Of two places that would read the same the first is the likely one: the other says its province too.
      const told = seen.has(label) ? { ...place, area: this.areaOf(found, found.admin2) } : place;
      seen.add(label);
      return [told];
    });
  }

  /**
   * Asks for a place by its number.
   *
   * @param id - its number in GeoNames, as {@link search} gives it.
   * @returns the place.
   * @throws NotFoundError when no place has that number, or it has no time zone.
   * @throws ServiceUnavailableError when it does not answer, or answers something else.
   */
  async place(id: number): Promise<Place> {
    const url = new URL(CONSTANTS.WEATHER.PLACE_URL);
    url.search = new URLSearchParams({ id: String(id), language: 'it', format: 'json' }).toString();
    const message = `There is no place with the id ${id}`;
    const missing = { status: CONSTANTS.WEATHER.UNKNOWN_PLACE_STATUS, message };
    const place = this.placeOf(
      this.read(await askOutside({ url, name: 'Open-Meteo', accept: 'application/json', missing }), placeAnswerSchema),
    );
    if (place === null) throw new NotFoundError(message);
    return place;
  }

  /**
   * @param found - a place, as Open-Meteo gives it.
   * @returns the place; `null` when it has no time zone, so no hour to show.
   */
  private placeOf(found: FoundPlace): Place | null {
    const { id, name, latitude, longitude, timezone: timeZone } = found;
    return timeZone === undefined ? null : { id, name, area: this.areaOf(found), latitude, longitude, timeZone };
  }

  /**
   * @param found - a place, as Open-Meteo gives it.
   * @param province - its province, for one that would read as another without it.
   * @returns where it is, from the nearest to the widest; `null` when nobody says.
   */
  private areaOf({ name, admin1, country }: FoundPlace, province?: string): string | null {
    const area = [province, admin1, country].filter(part => part !== undefined && part !== name).join(', ');
    return area === '' ? null : area;
  }

  /**
   * @param part - a part of the answer: the moment, the hours or the days.
   * @returns the names of the measures it is read for, as they are asked for; the time comes with them by itself.
   */
  private measuresOf({ shape }: { shape: Record<'time', unknown> }): string {
    return Object.keys(shape)
      .filter(name => name !== 'time')
      .join(',');
  }

  /**
   * @param text - the answer.
   * @param schema - the shape it must have.
   * @returns what it says.
   * @throws ServiceUnavailableError when it has another shape: it says which field, never the whole answer.
   */
  private read<Shape>(text: string, schema: { parse(answer: unknown): Shape }): Shape {
    try {
      return schema.parse(JSON.parse(text));
    } catch (error: unknown) {
      throw new ServiceUnavailableError('Open-Meteo answered something else than what was asked', { cause: error });
    }
  }
}

/** The instance the services use. */
export const openMeteoIntegration = new OpenMeteoIntegration();
