import { describe, expect, it } from 'vitest';
import type { Report } from '@models';
import { readingAt, weatherAt, whenAt } from '../../app/helpers/weather-reading.helper';
import { atHourOf, sampleReport, sampleWeather } from '../support/sample-report';
import { weatherOf, withHours } from '../support/sample-weather';

/**
 * @param change - what every day of the week has that is different.
 * @returns the report of the samples with those days.
 */
function reportWith(change: object): Report {
  const weather = sampleWeather();
  return sampleReport({ weather: { ...weather, days: weather.days.map(day => ({ ...day, ...change })) } });
}

describe('Given the weather of a moment', () => {
  it('Then it is the temperature and what the sky does, or what is known of them', () => {
    expect.assertions(4);
    const weather = weatherOf(sampleReport({ weather: sampleWeather(['rain', 72]) }));
    const cold = weatherOf(sampleReport({ weather: withHours(sampleWeather(), () => ({ temperature: undefined })) }));

    expect(weatherAt(weather, atHourOf(10.5))).toBe('6°, pioggia');
    expect(weatherAt(cold, atHourOf(10.5))).toBe('nuvole');
    expect(weatherAt(weather, atHourOf(80))).toBe('');
    expect(weatherAt(undefined, atHourOf(10))).toBe('');
  });
});

describe('Given the words under the line of the day', () => {
  it.each([
    ['now, by day', 10, undefined, 'Adesso 6°, nuvole', 'Adesso'],
    ['another hour', 10, 14.5, '6°, nuvole alle 14:30', 'Alle 14:30'],
    ['now, once the line is of tomorrow', 18.5, undefined, 'Domani, da −1° a 8°', 'Domani, da −1° a 8°'],
    ['an hour of that line', 18.5, 36, '6°, nuvole domani alle 12', 'Domani alle 12'],
  ])('Then of %s they say the weather, or the moment alone', (_case, now, peek, weather, moment) => {
    expect.assertions(2);
    const at = peek === undefined ? undefined : atHourOf(peek);

    expect(readingAt(sampleReport(), atHourOf(now), at).replaceAll('\u00a0', ' ')).toBe(weather);
    expect(whenAt(sampleReport(), atHourOf(now), at).replaceAll('\u00a0', ' ')).toBe(moment);
  });

  it('Then without a forecast they say the moment', () => {
    expect.assertions(3);
    const blind = sampleReport({ weather: undefined });

    expect(readingAt(blind, atHourOf(20), undefined)).toBe('Adesso');
    expect(whenAt(blind, atHourOf(20), undefined)).toBe('Adesso');
    expect(readingAt(blind, atHourOf(10), atHourOf(12)).replaceAll('\u00a0', ' ')).toBe('alle 12');
  });

  it.each([
    ['the lowest', { low: undefined }],
    ['the highest', { high: undefined }],
  ])('Then of a tomorrow without %s temperature they say its name', (_case, change) => {
    expect.assertions(1);

    expect(readingAt(reportWith(change), atHourOf(20), undefined)).toBe('Domani');
  });
});
