import { CONSTANTS } from '@constants';
import type { Correction, Forecast, MapPoint, PointForecast, StationReading } from '@models';

/**
 * Finds the stations that can say something of a place.
 *
 * @param place - the place.
 * @param readings - what the stations around have measured.
 * @returns the ones near enough, the nearest first; no more than what is worth asking about.
 */
export function nearestOf(place: MapPoint, readings: readonly StationReading[]): StationReading[] {
  const { RADIUS_KM, MOST } = CONSTANTS.STATIONS;
  return readings
    .map(reading => ({ reading, far: distanceOf(place, reading) }))
    .filter(({ far }) => far <= RADIUS_KM)
    .sort((one, two) => one.far - two.far)
    .slice(0, MOST)
    .map(({ reading }) => reading);
}

/**
 * Says how far off the forecast of a place is, from how far off it is at the stations around.
 *
 * What a station measures is true of the point it is in, and for the place even the nearest one is a worse guess than
 * the forecast. How wrong the forecast is there is another thing: it is much the same all around, so many stations
 * together tell it. The near ones, and the ones as high as the place, count for more; one that says something else than
 * the others is in the sun, or broken, and is left out.
 *
 * @param place - the place.
 * @param here - what the forecast says there.
 * @param readings - what the stations have measured.
 * @param there - what the forecast says at each of them, in the same order.
 * @returns the correction; nothing when the stations are too few to be believed.
 */
export function correctionOf(
  place: MapPoint,
  here: PointForecast,
  readings: readonly StationReading[],
  there: readonly PointForecast[],
): Correction | undefined {
  const { REACH_KM, REACH_M, MOST_DEGREES, SPREADS, LEAST_SPREAD, FEWEST, DOUBT } = CONSTANTS.STATIONS;
  const errors = readings.flatMap((reading, index) => {
    const forecast = there[index];
    const expected = forecast && temperatureAt(forecast, reading.at);
    if (forecast === undefined || expected === undefined) return [];
    const degrees = reading.temperature - expected;
    const climb = Math.abs(forecast.elevation - here.elevation);
    const weight = Math.exp(-distanceOf(place, reading) / REACH_KM - climb / REACH_M);
    return Math.abs(degrees) > MOST_DEGREES ? [] : [{ at: reading.at, degrees, weight }];
  });
  const middle = medianOf(errors.map(({ degrees }) => degrees));
  const spread = medianOf(errors.map(({ degrees }) => Math.abs(degrees - middle)));
  const kept = errors.filter(({ degrees }) => Math.abs(degrees - middle) <= Math.max(LEAST_SPREAD, SPREADS * spread));
  if (kept.length < FEWEST) return undefined;
  const weight = kept.reduce((sum, one) => sum + one.weight, 0);
  return {
    at: kept.reduce((sum, one) => sum + one.weight * one.at, 0) / weight,
    // As if where the forecast is right there were one more station: when all of them are far, they change little.
    degrees: kept.reduce((sum, one) => sum + one.weight * one.degrees, 0) / (weight + DOUBT),
    stations: kept.length,
  };
}

/**
 * Puts right the temperatures of a forecast. How wrong it is now says little of tomorrow: the longer from that moment,
 * the less they change. The lowest and the highest of a day move as much as the ones of its hours.
 *
 * @param forecast - the forecast.
 * @param correction - how far off it was, and when.
 * @returns the forecast, with the temperatures put right.
 */
export function correctedForecast(forecast: Forecast, { at, degrees }: Correction): Forecast {
  const corrected = <Moment extends { at: number; temperature: number | null }>(moment: Moment): Moment => {
    const far = Math.abs(moment.at - at) * CONSTANTS.SECOND_MS;
    const change = degrees * Math.exp(-far / CONSTANTS.STATIONS.FADING_MS);
    return { ...moment, temperature: moment.temperature === null ? null : moment.temperature + change };
  };
  const hours = forecast.hours.map(corrected);
  const days = forecast.days.map(day => {
    const before = temperaturesFrom(day.at, forecast.hours);
    const after = temperaturesFrom(day.at, hours);
    if (before.length === 0) return day;
    const low = day.low === null ? null : day.low + Math.min(...after) - Math.min(...before);
    const high = day.high === null ? null : day.high + Math.max(...after) - Math.max(...before);
    return { ...day, low, high };
  });
  return { current: corrected(forecast.current), hours, days };
}

/**
 * @param midnight - when a day begins, in seconds since 1970.
 * @param hours - the hours of a forecast.
 * @returns the temperatures of that day, as far as they are known.
 */
function temperaturesFrom(midnight: number, hours: Forecast['hours']): number[] {
  const end = midnight + (24 * CONSTANTS.HOUR_MS) / CONSTANTS.SECOND_MS;
  return hours.flatMap(({ at, temperature }) =>
    at < midnight || at >= end || temperature === null ? [] : temperature,
  );
}

/**
 * @param forecast - what the forecast says at a point.
 * @param at - a moment.
 * @returns the temperature it says for that moment, on the line between the two hours around it; nothing when it does
 * not reach it, or does not know one of them.
 */
function temperatureAt({ hours }: PointForecast, at: number): number | undefined {
  const next = hours.findIndex(hour => hour.at > at);
  const [from, to] = [hours[next - 1], hours[next]];
  if (from?.temperature == null || to?.temperature == null) return undefined;
  return from.temperature + ((to.temperature - from.temperature) * (at - from.at)) / (to.at - from.at);
}

/**
 * @param one - a point.
 * @param two - another one, not far from it.
 * @returns how far they are, in kilometres, as if the earth between them were flat.
 */
function distanceOf(one: MapPoint, two: MapPoint): number {
  const narrower = Math.cos((one.latitude * Math.PI) / 180);
  const degrees = Math.hypot(one.latitude - two.latitude, (one.longitude - two.longitude) * narrower);
  return degrees * CONSTANTS.STATIONS.DEGREE_KM;
}

/**
 * @param values - some numbers.
 * @returns the one in the middle, or halfway between the two in the middle; 0 when there are none.
 */
function medianOf(values: readonly number[]): number {
  const sorted = [...values].sort((one, two) => one - two);
  const [low = 0, high = low] = sorted.slice(Math.ceil(sorted.length / 2) - 1, Math.floor(sorted.length / 2) + 1);
  return (low + high) / 2;
}
