import { CONSTANTS } from '@constants';
import type { DayLine, Report, WeatherDay, WetSpell } from '@models';
import { addDays } from './days.helper';
import { weatherDayAt } from './sky.helper';
import { hourOf } from './wall-clock.helper';

/**
 * Makes the line of the day: the light from the sunrise to the sunset, with the appointments and what falls in between.
 * Once it is dark it is tomorrow's.
 *
 * @param report - the report.
 * @param now - the moment it is.
 * @param timeZone - the time zone of the place.
 * @returns the line; nothing when nobody knows when the sun rises that day.
 */
export function dayLineOf(report: Report, now: number, timeZone: string): DayLine | undefined {
  const { weather, days } = report;
  const today = weatherDayAt(weather, now);
  if (!today) return undefined;
  const isTomorrow = typeof today.sun === 'object' && now > today.sun.set + CONSTANTS.SKY.TWILIGHT_MS;
  const shown = isTomorrow ? weather?.days.find(({ day }) => day === addDays(today.day, 1)) : today;
  if (!shown) return undefined;
  const { from, to } = endsOf(shown);
  const shareOf = (instant: number): number => Math.min(100, Math.max(0, ((instant - from) / (to - from)) * 100));
  const appointments = days.find(({ day }) => day === shown.day)?.appointments ?? [];
  const hasSun = typeof shown.sun === 'object';
  return {
    from,
    to,
    isTomorrow,
    start: hourOf(from, timeZone),
    end: hourOf(to, timeZone),
    startName: hasSun ? 'Alba' : 'Mezzanotte',
    endName: hasSun ? 'Tramonto' : 'Mezzanotte',
    parts: partsOf(shown),
    wet: wetSpells(report, from, to).map(({ condition, mark, from: start, to: end }) => ({
      condition,
      mark,
      from: shareOf(start),
      size: shareOf(end) - shareOf(start),
    })),
    dots: appointments.flatMap(({ time }) =>
      time && time.start > from && time.start < to ? [shareOf(time.start)] : [],
    ),
  };
}

/**
 * Finds when something falls, or hides the view, between two moments.
 *
 * @param report - the report.
 * @param from - the first moment.
 * @param to - the last one.
 * @returns the spells of rain, storm, snow and fog, whole: they can begin before and end after.
 */
export function wetSpells({ weather }: Report, from: number, to: number): WetSpell[] {
  const spells: WetSpell[] = [];
  for (const { from: start, condition } of weather?.hours ?? []) {
    const mark = CONSTANTS.DAY_LINE.MARKS[condition];
    if (!mark) continue;
    const end = start + CONSTANTS.HOUR_MS;
    const last = spells.at(-1);
    if (last?.condition === condition && last.to === start) last.to = end;
    else spells.push({ condition, mark, from: start, to: end });
  }
  return spells.filter(spell => spell.to > from && spell.from < to);
}

/**
 * @param day - the day the line is of.
 * @returns its two ends: the sunrise and the sunset, or the two midnights where there is neither.
 */
function endsOf({ from, sun }: WeatherDay): { from: number; to: number } {
  return typeof sun === 'object' ? { from: sun.rise, to: sun.set } : { from, to: from + CONSTANTS.DAY_MS };
}

/**
 * @param day - the day the line is of.
 * @returns its colours.
 */
function partsOf({ sun }: WeatherDay): DayLine['parts'] {
  const { PARTS, ALWAYS, NEVER } = CONSTANTS.DAY_LINE;
  if (typeof sun === 'object') return PARTS;
  return sun === 'always' ? ALWAYS : NEVER;
}
