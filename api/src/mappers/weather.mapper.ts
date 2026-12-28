import { HeadlineDto, WeatherDayDto, WeatherDto, WeatherHourDto } from 'dto';
import type { Weather } from '@models';

/**
 * @param weather - the weather from WeatherService.
 * @returns the dto the client reads: what nobody knows is left out, and is never a zero.
 */
export function toWeatherDto({ readAt, stations, hours, days, headlines }: Weather): WeatherDto {
  return Object.assign(new WeatherDto(), {
    readAt: readAt.toISOString(),
    stations: stations ?? undefined,
    hours: hours.map(({ from, condition, temperature, chance }) =>
      Object.assign(new WeatherHourDto(), {
        from: from.toISOString(),
        condition,
        temperature: temperature ?? undefined,
        chance: chance ?? undefined,
      } satisfies WeatherHourDto),
    ),
    days: days.map(({ day, from, condition, low, high, daylight, sunrise, sunset }) =>
      Object.assign(new WeatherDayDto(), {
        day,
        from: from.toISOString(),
        condition,
        low: low ?? undefined,
        high: high ?? undefined,
        daylight,
        sunrise: sunrise?.toISOString(),
        sunset: sunset?.toISOString(),
      } satisfies WeatherDayDto),
    ),
    headlines: headlines.map(({ from, lead, rest }) =>
      Object.assign(new HeadlineDto(), { from: from.toISOString(), lead, rest } satisfies HeadlineDto),
    ),
  } satisfies WeatherDto);
}
