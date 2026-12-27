import { z } from 'zod';
import { CONSTANTS } from '@constants';
import { askOutside } from '@helpers';
import { type Forecast, type Place, ServiceUnavailableError } from '@models';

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
    const url = new URL(CONSTANTS.WEATHER.FORECAST_URL);
    url.search = new URLSearchParams({
      latitude: String(latitude),
      longitude: String(longitude),
      timezone: timeZone,
      timeformat: 'unixtime',
      forecast_days: String(CONSTANTS.WEATHER.DAYS),
      current: 'temperature_2m,weather_code,cloud_cover',
      hourly: 'temperature_2m,weather_code,cloud_cover,precipitation_probability',
      daily: 'temperature_2m_min,temperature_2m_max,sunrise,sunset,daylight_duration',
    }).toString();
    const number = z.number().nullable();
    const { current, hourly, daily } = this.read(
      await askOutside({ url, name: 'Open-Meteo', accept: 'application/json' }),
      z.object({
        current: z.object({ time: z.number(), temperature_2m: number, weather_code: number, cloud_cover: number }),
        hourly: z.object({
          time: z.array(z.number()).min(1),
          temperature_2m: z.array(number),
          weather_code: z.array(number),
          cloud_cover: z.array(number),
          precipitation_probability: z.array(number),
        }),
        daily: z.object({
          time: z.array(z.number()).min(1),
          temperature_2m_min: z.array(number),
          temperature_2m_max: z.array(number),
          sunrise: z.array(number),
          sunset: z.array(number),
          daylight_duration: z.array(number),
        }),
      }),
    );
    return {
      current: {
        at: current.time,
        code: current.weather_code,
        clouds: current.cloud_cover,
        temperature: current.temperature_2m,
      },
      hours: hourly.time.map((at, index) => ({
        at,
        code: hourly.weather_code[index] ?? null,
        clouds: hourly.cloud_cover[index] ?? null,
        temperature: hourly.temperature_2m[index] ?? null,
        chance: hourly.precipitation_probability[index] ?? null,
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
   * Looks for the places of a name, or that begin with it.
   *
   * @param name - the name.
   * @returns the places, the most likely first; none when nothing has that name.
   * @throws ServiceUnavailableError when it does not answer, or answers something else.
   */
  async search(name: string): Promise<Place[]> {
    const url = new URL(CONSTANTS.WEATHER.SEARCH_URL);
    const count = String(CONSTANTS.PLACES.FOUND);
    url.search = new URLSearchParams({ name, count, language: 'it', format: 'json' }).toString();
    const { results } = this.read(
      await askOutside({ url, name: 'Open-Meteo', accept: 'application/json' }),
      z.object({
        // With nothing to give, it leaves the list out. A place without a zone, such as an ocean, has no hour to show.
        results: z
          .array(
            z.object({
              id: z.int(),
              name: z.string(),
              latitude: z.number(),
              longitude: z.number(),
              timezone: z.string().optional(),
              admin1: z.string().optional(),
              admin2: z.string().optional(),
              country: z.string().optional(),
            }),
          )
          .default([]),
      }),
    );
    const seen = new Set<string>();
    return results.flatMap(({ id, name: found, latitude, longitude, timezone, admin1, admin2, country }) => {
      if (timezone === undefined) return [];
      const joined = (parts: (string | undefined)[]): string =>
        parts.filter(part => part !== undefined && part !== found).join(', ');
      const wide = joined([admin1, country]);
      // Of two places that would read the same the first is the likely one: the other says its province too.
      const area = seen.has(`${found}, ${wide}`) ? joined([admin2, admin1, country]) : wide;
      seen.add(`${found}, ${wide}`);
      return [{ id, name: found, area: area === '' ? null : area, latitude, longitude, timeZone: timezone }];
    });
  }

  /**
   * @param text - the answer.
   * @param schema - the shape it must have.
   * @returns what it says.
   * @throws ServiceUnavailableError when it has another shape: it says which field, never the whole answer.
   */
  private read<Shape>(text: string, schema: z.ZodType<Shape>): Shape {
    try {
      return schema.parse(JSON.parse(text));
    } catch (error: unknown) {
      throw new ServiceUnavailableError('Open-Meteo answered something else than what was asked', { cause: error });
    }
  }
}

/** The instance the services use. */
export const openMeteoIntegration = new OpenMeteoIntegration();
