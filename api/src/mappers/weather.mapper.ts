import { HeadlineDto, WeatherDayDto, WeatherDto, WeatherHourDto, WindDto } from 'dto';
import type { Weather } from '@models';

/**
 * @param weather - the weather from WeatherService.
 * @returns the dto the client reads: what nobody knows is left out, and is never a zero.
 */
export function toWeatherDto({ readAt, stations, hours, days, winds, headlines }: Weather): WeatherDto {
  return Object.assign(new WeatherDto(), {
    readAt: readAt.toISOString(),
    stations: stations ?? undefined,
    hours: hours.map(hour =>
      Object.assign(new WeatherHourDto(), {
        from: hour.from.toISOString(),
        condition: hour.condition,
        temperature: hour.temperature ?? undefined,
        feels: hour.feels ?? undefined,
        chance: hour.chance ?? undefined,
        rain: hour.rain ?? undefined,
        snow: hour.snow ?? undefined,
        wind: hour.wind ?? undefined,
        windFrom: hour.windFrom ?? undefined,
        gusts: hour.gusts ?? undefined,
        humidity: hour.humidity ?? undefined,
        uv: hour.uv ?? undefined,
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
