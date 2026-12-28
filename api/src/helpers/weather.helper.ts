import { CONSTANTS } from '@constants';
import type {
  Condition,
  ForecastDay,
  ForecastHour,
  ForecastMoment,
  PolarLight,
  SavedForecast,
  SunLight,
  Weather,
  WeatherDay,
  WeatherHour,
} from '@models';
import { headlinesOf } from './headlines.helper.ts';
import { correctedForecast } from './station-correction.helper.ts';
import { dayAt, hourAt, startOfDay } from './zoned-time.helper.ts';

/**
 * Turns the last forecast of a place into its weather, from today on: the numbers become the words of the report.
 *
 * @param saved - the forecast, with when it was read.
 * @param timeZone - the zone of the place.
 * @param now - the moment the report is written.
 * @returns the weather; `null` when the forecast is so old that it says nothing of today.
 */
export function weatherOf({ readAt, forecast: saved }: SavedForecast, timeZone: string, now: Date): Weather | null {
  const { correction } = saved;
  const forecast = correction === undefined ? saved : correctedForecast(saved, correction);
  const today = startOfDay(dayAt(now, timeZone), timeZone);
  const all = forecast.hours
    .filter(({ at }) => at * CONSTANTS.SECOND_MS >= today.getTime())
    .map((hour, index, hours) => withReading(weatherHourOf(hour, hours[index + 1]), forecast.current));
  const days = forecast.days.map(day => weatherDayOf(day, all, timeZone)).filter(({ from }) => from >= today);
  if (all.length === 0 || days.length === 0) return null;
  return {
    readAt,
    stations: correction?.stations ?? null,
    hours: all.slice(0, CONSTANTS.WEATHER.HOURS),
    days,
    // From all the hours, and not only the ones of the report: its last evening speaks of the night after it.
    headlines: headlinesOf(all, days, timeZone),
  };
}

/**
 * Reads what happens in an hour. What falls in it is told by the next moment of the forecast, which counts what fell
 * before it; the clouds, the fog and the temperature are the ones of the moment it begins.
 *
 * @param hour - the moment the hour begins at.
 * @param next - the moment it ends at; none for the last one, of which nobody knows whether it rains.
 * @returns the hour.
 */
function weatherHourOf(hour: ForecastHour, next: ForecastHour | undefined): WeatherHour {
  const falls = next !== undefined && isFalling(next.code);
  const code = falls ? next.code : isFalling(hour.code) ? null : hour.code;
  const chance = rounded(next?.chance ?? null);
  return {
    from: new Date(hour.at * CONSTANTS.SECOND_MS),
    condition: conditionOf(code, falls ? (next.clouds ?? hour.clouds) : hour.clouds, chance),
    temperature: rounded(hour.temperature),
    chance,
  };
}

/**
 * Puts the reading of the moment in the hour it was taken in: how it is outside wins over how it was forecast to be.
 *
 * @param hour - an hour.
 * @param reading - the reading.
 * @returns the hour, as it is when the reading was taken in it, or as it was.
 */
function withReading(hour: WeatherHour, reading: ForecastMoment): WeatherHour {
  const age = reading.at * CONSTANTS.SECOND_MS - hour.from.getTime();
  if (age < 0 || age >= CONSTANTS.HOUR_MS) return hour;
  return {
    ...hour,
    condition: reading.code === null ? hour.condition : conditionOf(reading.code, reading.clouds, null),
    temperature: rounded(reading.temperature) ?? hour.temperature,
  };
}

/**
 * Reads a day. Its name comes from its noon, which is of the right day even past a clock change, when the forecast's
 * midnight is not the one there.
 *
 * @param day - the day of the forecast.
 * @param hours - the hours of all the days.
 * @param timeZone - the zone of the place.
 * @returns the day, with the word for its daytime.
 */
function weatherDayOf(day: ForecastDay, hours: readonly WeatherHour[], timeZone: string): WeatherDay {
  const name = dayAt(new Date(day.at * CONSTANTS.SECOND_MS + CONSTANTS.WEATHER.NOON_MS), timeZone);
  const { FROM, TO } = CONSTANTS.WEATHER.DAYTIME;
  const daytime = hours.filter(hour => {
    const clock = hourAt(hour.from, timeZone);
    return clock >= FROM && clock < TO && dayAt(hour.from, timeZone) === name;
  });
  return {
    day: name,
    from: startOfDay(name, timeZone),
    condition: dayWordOf(daytime.map(({ condition }) => condition)),
    low: rounded(day.low),
    high: rounded(day.high),
    ...lightOf(day),
  };
}

/**
 * Says when the sun rises and sets, if it does. Where it does not, Open-Meteo gives the midnight for both, so how long
 * the light lasts is what tells.
 *
 * @param day - the day of the forecast.
 * @returns the light of the day.
 */
function lightOf({ daylight, sunrise, sunset }: ForecastDay): SunLight | PolarLight {
  if (daylight !== null && daylight >= 86_400) return { daylight: 'always', sunrise: null, sunset: null };
  if (daylight === 0 || sunrise === null || sunset === null) return { daylight: 'never', sunrise: null, sunset: null };
  return {
    daylight: 'sun',
    sunrise: new Date(sunrise * CONSTANTS.SECOND_MS),
    sunset: new Date(sunset * CONSTANTS.SECOND_MS),
  };
}

/**
 * Finds the word for a day from its hours: what falls for long enough wins, and otherwise it is how much sun there is.
 * Open-Meteo's own word is the worst hour of the 24, so a drop at three in the morning would make a rainy day.
 *
 * @param conditions - the condition of each hour of the daytime; none when the forecast does not reach it.
 * @returns the word.
 */
function dayWordOf(conditions: readonly Condition[]): Condition {
  const count = (...kinds: Condition[]): number => conditions.filter(condition => kinds.includes(condition)).length;
  const { SNOW, RAIN, WET, FOG } = CONSTANTS.WEATHER.DAY_WORD;
  if (count('storm') > 0) return 'storm';
  if (count('snow') >= SNOW) return 'snow';
  if (count('rain') >= RAIN) return 'rain';
  const sunny = count('clear', 'partly', 'shower');
  if (count('rain', 'drizzle', 'shower') >= WET) return sunny * 2 >= conditions.length ? 'shower' : 'drizzle';
  if (count('fog') >= FOG) return 'fog';
  if (count('clear') * 3 >= conditions.length * 2 && conditions.length > 0) return 'clear';
  return sunny * 3 >= conditions.length && sunny > 0 ? 'partly' : 'cloud';
}

/**
 * @param code - a WMO code.
 * @returns whether it is about something that falls: drizzle, rain, snow, a storm.
 */
function isFalling(code: number | null): boolean {
  return code !== null && code >= 51;
}

/**
 * @param code - the WMO code; `null` when only the clouds are known.
 * @param clouds - how much of the sky they cover, in hundredths.
 * @param chance - how likely it is that something falls, in hundredths; `null` for what is falling already.
 * @returns the word for that sky.
 */
function conditionOf(code: number | null, clouds: number | null, chance: number | null): Condition {
  const { CODES, LIGHT_RAIN, CLOUDS } = CONSTANTS.WEATHER;
  if (code !== null && (LIGHT_RAIN.CODES as readonly number[]).includes(code)) {
    if (chance !== null && chance < LIGHT_RAIN.MIN_CHANCE) return skyOf(clouds);
    return clouds !== null && clouds <= CLOUDS.PARTLY ? 'shower' : 'drizzle';
  }
  return (code === null ? undefined : CODES[code]) ?? skyOf(clouds);
}

/**
 * @param clouds - how much of the sky they cover, in hundredths; when nobody knows, all of it.
 * @returns the word for a dry sky.
 */
function skyOf(clouds: number | null): Condition {
  const { CLEAR, PARTLY } = CONSTANTS.WEATHER.CLOUDS;
  if (clouds === null || clouds > PARTLY) return 'cloud';
  return clouds <= CLEAR ? 'clear' : 'partly';
}

/**
 * @param value - a number, or `null`.
 * @returns the nearest whole number, never a negative zero; `null` stays `null`, never a zero.
 */
function rounded(value: number | null): number | null {
  return value === null ? null : Math.round(value) + 0;
}
