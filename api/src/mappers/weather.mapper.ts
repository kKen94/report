import { HeadlineDto, WeatherDayDto, WeatherDto, WeatherHourDto, WindDto } from 'dto';
import { CONSTANTS } from '@constants';
import type { Weather } from '@models';

/**
 * @param weather - the weather from WeatherService.
 * @returns the dto the client reads: what nobody knows is left out, and is never a zero.
 */
export function toWeatherDto({ readAt, stations, hours, days, winds, headlines }: Weather): WeatherDto {
  return Object.assign(new WeatherDto(), {
    readAt: readAt.toISOString(),
    stations: stations ?? undefined,
    hours: hours.slice(0, CONSTANTS.WEATHER.HOURS).map(({ from, condition, temperature, chance, gusts }) =>
      Object.assign(new WeatherHourDto(), {
        from: from.toISOString(),
        condition,
        temperature: temperature ?? undefined,
        chance: chance ?? undefined,
        gusts: gusts ?? undefined,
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
    winds: winds.map(({ from, to }) =>
      Object.assign(new WindDto(), {
        from: new Date(from).toISOString(),
        to: new Date(to).toISOString(),
      } satisfies WindDto),
    ),
    headlines: headlines.map(({ from, lead, rest }) =>
      Object.assign(new HeadlineDto(), { from: from.toISOString(), lead, rest } satisfies HeadlineDto),
    ),
  } satisfies WeatherDto);
}
