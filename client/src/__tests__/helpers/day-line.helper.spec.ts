import { describe, expect, it } from 'vitest';
import { CONSTANTS } from '@constants';
import type { Report } from '@models';
import { dayLineOf, wetSpells } from '../../app/helpers/day-line.helper';
import { appointment, atHourOf, sampleReport, sampleWeather } from '../support/sample-report';

const ROME = 'Europe/Rome';
/** The two ends of the line: 7:50 and 16:40. */
const RISE = atHourOf(7 + 50 / 60);
const SET = atHourOf(16 + 40 / 60);

/**
 * @param sun - what the sun does, near the poles.
 * @returns a report from there.
 */
function polarReport(sun: 'always' | 'never'): Report {
  const report = sampleReport();
  const { weather } = report;
  return { ...report, weather: weather && { ...weather, days: weather.days.map(day => ({ ...day, sun })) } };
}

describe('Given the line of the day', () => {
  it('Then it goes from the sunrise to the sunset, with its colours', () => {
    expect.assertions(1);

    expect(dayLineOf(sampleReport(), atHourOf(10), ROME)).toEqual({
      from: RISE,
      to: SET,
      isTomorrow: false,
      start: '7:50',
      end: '16:40',
      startName: 'Alba',
      endName: 'Tramonto',
      parts: CONSTANTS.DAY_LINE.PARTS,
      wet: [],
      dots: [],
    });
  });

  it('Then its colours cover it all, one after the other', () => {
    expect.assertions(3);

    for (const parts of [CONSTANTS.DAY_LINE.PARTS, CONSTANTS.DAY_LINE.ALWAYS, CONSTANTS.DAY_LINE.NEVER]) {
      let end = 0;
      for (const { from, size } of parts) end = from === end ? from + size : Number.NaN;

      expect(end).toBe(100);
    }
  });

  it('Then it has a dot where each appointment starts, but not for one before, after, or of the whole day', () => {
    expect.assertions(2);
    const middle = 12.25;
    const appointments = [
      appointment('Festa'),
      appointment('Corsa', [7, 8]),
      appointment('Pranzo', [middle, 13]),
      appointment('Cena', [20, 22]),
    ];

    const line = dayLineOf(sampleReport({ days: [{ day: '2026-12-28', appointments }] }), atHourOf(10), ROME);

    expect(line?.dots).toHaveLength(1);
    expect(line?.dots[0]).toBeCloseTo(50, 5);
  });

  it('Then what falls is marked where it falls, within the line', () => {
    expect.assertions(3);
    const weather = sampleWeather(['cloud', 6], ['rain', 3], ['cloud', 5], ['snow', 8], ['cloud', 1]);

    const wet = dayLineOf(sampleReport({ weather }), atHourOf(10), ROME)?.wet ?? [];

    expect(wet.map(({ condition, mark }) => [condition, mark])).toEqual([
      ['rain', CONSTANTS.DAY_LINE.MARKS.rain],
      ['snow', CONSTANTS.DAY_LINE.MARKS.snow],
    ]);
    expect(wet[0]).toMatchObject({ from: 0 });
    expect((wet[1]?.from ?? 0) + (wet[1]?.size ?? 0)).toBeCloseTo(100, 5);
  });

  it('Then once it is dark it is tomorrow’s', () => {
    expect.assertions(3);
    const tomorrow = { day: '2026-12-29', appointments: [appointment('Riunione', [24 + 12.25, 24 + 13])] };
    const report = sampleReport({ days: [tomorrow] });

    expect(dayLineOf(report, atHourOf(17), ROME)?.isTomorrow).toBe(false);

    const line = dayLineOf(report, atHourOf(18), ROME);

    expect(line).toMatchObject({ isTomorrow: true, from: atHourOf(24 + 7 + 50 / 60) });
    expect(line?.dots[0]).toBeCloseTo(50, 5);
  });

  it.each([
    ['always', CONSTANTS.DAY_LINE.ALWAYS],
    ['never', CONSTANTS.DAY_LINE.NEVER],
  ] as const)('Then where the sun is %s up it goes from a midnight to the next, all of one colour', (sun, parts) => {
    expect.assertions(1);

    expect(dayLineOf(polarReport(sun), atHourOf(20), ROME)).toMatchObject({
      from: atHourOf(0),
      to: atHourOf(24),
      isTomorrow: false,
      start: '0:00',
      end: '0:00',
      startName: 'Mezzanotte',
      endName: 'Mezzanotte',
      parts,
    });
  });

  it('Then there is none for a day the forecast does not reach', () => {
    expect.assertions(3);

    expect(dayLineOf(sampleReport({ weather: undefined }), atHourOf(10), ROME)).toBeUndefined();
    expect(dayLineOf(sampleReport(), atHourOf(24 * 8), ROME)).toBeUndefined();
    // The evening of its last day.
    expect(dayLineOf(sampleReport(), atHourOf(24 * 6 + 20), ROME)).toBeUndefined();
  });
});

describe('Given the hours when something falls', () => {
  it('Then the ones in a row are one spell, whole even when it begins before or ends after', () => {
    expect.assertions(1);
    const weather = sampleWeather(['rain', 9], ['storm', 1], ['rain', 1], ['cloud', 3], ['fog', 58]);

    const spells = wetSpells(sampleReport({ weather }), atHourOf(8), atHourOf(20));

    expect(spells.map(({ condition, from, to }) => [condition, from, to])).toEqual([
      ['rain', atHourOf(0), atHourOf(9)],
      ['storm', atHourOf(9), atHourOf(10)],
      ['rain', atHourOf(10), atHourOf(11)],
      ['fog', atHourOf(14), atHourOf(72)],
    ]);
  });

  it('Then the ones out of the two moments are left out, and without a forecast there are none', () => {
    expect.assertions(2);
    const weather = sampleWeather(['rain', 2], ['cloud', 20], ['rain', 1], ['cloud', 1]);

    expect(wetSpells(sampleReport({ weather }), atHourOf(2), atHourOf(22))).toEqual([]);
    expect(wetSpells(sampleReport({ weather: undefined }), atHourOf(0), atHourOf(24))).toEqual([]);
  });
});
