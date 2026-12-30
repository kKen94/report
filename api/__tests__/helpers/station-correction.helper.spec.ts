import { describe, expect, it } from 'vitest';
import { CONSTANTS } from '@constants';
import { correctionOf, nearestOf } from '@helpers';
import type { PointForecast, StationReading } from '@models';
import { correctedForecast } from '../../src/helpers/station-correction.helper.ts';
import { TOWN } from '../mocks/place.mock.ts';
import { AROUND, HOUR, SIX } from '../mocks/station.mock.ts';
import { OLD_MEASURES } from '../mocks/weather.mock.ts';
import { at, sampleForecast } from '../support/sample-weather.ts';

/**
 * @param temperature - what the forecast says for the hours around six, the same for all.
 * @param elevation - how high the point is.
 * @returns the forecast of a point.
 */
function forecastOf(temperature: number | null, elevation = 50): PointForecast {
  return { elevation, hours: [-1, 0, 1].map(hour => ({ at: SIX + hour * HOUR, temperature })) };
}

/**
 * @param readings - what the stations have measured; the forecast says two degrees at each.
 * @returns the correction for the town.
 */
function correct(readings: readonly StationReading[]): ReturnType<typeof correctionOf> {
  return correctionOf(
    TOWN,
    forecastOf(2),
    readings,
    readings.map(() => forecastOf(2)),
  );
}

describe('Given the weather stations around a town', () => {
  describe('When the ones to ask about are chosen', () => {
    it('Then they are the near ones, the nearest first, and none beyond 25 km', () => {
      expect.assertions(1);
      const [near] = AROUND as [StationReading];
      const steps = [0.2, 0.1, 0.3, 0.02];
      const readings = steps.map(step => ({ ...near, latitude: TOWN.latitude + step }));

      expect(nearestOf(TOWN, readings).map(({ latitude }) => latitude - TOWN.latitude)).toEqual([
        expect.closeTo(0.02),
        expect.closeTo(0.1),
        expect.closeTo(0.2),
      ]);
    });

    it('Then a degree towards the east is shorter than one towards the north', () => {
      expect.assertions(1);
      const [near] = AROUND as [StationReading];

      expect(nearestOf(TOWN, [{ ...near, longitude: TOWN.longitude + 0.3, latitude: TOWN.latitude }])).toHaveLength(1);
    });

    it('Then they are twelve at most', () => {
      expect.assertions(1);

      expect(nearestOf(TOWN, Array.from({ length: 5 }, () => AROUND).flat())).toHaveLength(12);
    });
  });

  describe('When they say how far off the forecast is', () => {
    it('Then the place takes nearly all of what they agree on, of when they measured it', () => {
      expect.assertions(1);

      // Four stations at about two kilometres: each weighs 0.68, and the forecast 0.15.
      expect(correct(AROUND)).toEqual({
        at: expect.closeTo(SIX) as number,
        degrees: expect.closeTo(1.9, 1) as number,
        stations: 4,
      });
    });

    it('Then far ones, or ones much higher, change it little', () => {
      expect.assertions(2);
      const far = AROUND.map(reading => ({ ...reading, latitude: TOWN.latitude + 0.2 }));
      const high = correctionOf(
        TOWN,
        forecastOf(2),
        AROUND,
        AROUND.map(() => forecastOf(2, 650)),
      );

      expect(correct(far)?.degrees).toBeCloseTo(0.8, 1);
      expect(high?.degrees).toBeLessThan(0.1);
    });

    it('Then ones a hundred metres higher still count, for about a third', () => {
      expect.assertions(1);
      const higher = AROUND.map(() => forecastOf(2, 150));

      // Four stations that weigh 0.25 each: the one of the forecast, 0.15, counts for more than before.
      expect(correctionOf(TOWN, forecastOf(2), AROUND, higher)?.degrees).toBeCloseTo(1.74, 1);
    });

    it('Then a near one counts for more than a far one', () => {
      expect.assertions(1);
      const [near, ...others] = AROUND as [StationReading, ...StationReading[]];
      const far = others.map(reading => ({ ...reading, latitude: TOWN.latitude + 0.15, temperature: 3 }));

      expect(correct([near, ...far])?.degrees).toBeGreaterThan(1.3);
    });

    it('Then the measure is compared with what the forecast says between two hours', () => {
      expect.assertions(1);
      const rising = {
        elevation: 50,
        hours: [0, 1].map(hour => ({ at: SIX + hour * HOUR, temperature: 2 + 2 * hour })),
      };
      const readings = AROUND.map(reading => ({ ...reading, at: SIX + HOUR / 2, temperature: 3 }));

      expect(
        correctionOf(
          TOWN,
          rising,
          readings,
          readings.map(() => rising),
        )?.degrees,
      ).toBeCloseTo(0);
    });

    it('Then one that says something else than all the others is left out', () => {
      expect.assertions(1);
      const [near] = AROUND as [StationReading];

      expect(correct([...AROUND, { ...near, temperature: 9 }])).toMatchObject({ stations: 4 });
    });

    it('Then the odd one is found wherever it is among the others', () => {
      expect.assertions(1);
      const [near] = AROUND as [StationReading];
      const readings = [4, 4.2, 11, 4.4, 4.1].map(temperature => ({ ...near, temperature }));

      expect(correct(readings)).toMatchObject({ stations: 4 });
    });

    it('Then two halves that do not agree are all believed: nobody knows which one is right', () => {
      expect.assertions(1);
      const [near] = AROUND as [StationReading];
      const readings = [2, 2, 6, 6].map(temperature => ({ ...near, temperature }));

      expect(correct(readings)).toMatchObject({ stations: 4 });
    });

    it('Then ones that differ by less than a degree are all believed, even when most say the same', () => {
      expect.assertions(1);
      const [near] = AROUND as [StationReading];

      expect(correct([...AROUND, { ...near, temperature: 4.9 }])).toMatchObject({ stations: 5 });
    });

    it('Then broken ones are never believed, however many they are', () => {
      expect.assertions(1);

      expect(correct(AROUND.map(reading => ({ ...reading, temperature: -273.15 })))).toBeUndefined();
    });

    it('Then two are too few', () => {
      expect.assertions(1);

      expect(correct(AROUND.slice(0, 2))).toBeUndefined();
    });

    it('Then one that has measured when the forecast is over does not spoil the others', () => {
      expect.assertions(1);
      const [near] = AROUND as [StationReading];
      const late = { ...near, at: SIX + 5 * HOUR };

      expect(correct([...AROUND.slice(0, 2), late, ...AROUND.slice(2)])).toMatchObject({ stations: 4 });
    });

    it('Then nobody says anything where the forecast does not reach the measure, or does not know the temperature', () => {
      expect.assertions(4);
      const late = AROUND.map(reading => ({ ...reading, at: SIX + 5 * HOUR }));
      const early = AROUND.map(reading => ({ ...reading, at: SIX - 5 * HOUR }));

      expect(correct(late)).toBeUndefined();
      expect(correct(early)).toBeUndefined();
      expect(
        correctionOf(
          TOWN,
          forecastOf(2),
          AROUND,
          AROUND.map(() => forecastOf(null)),
        ),
      ).toBeUndefined();
      expect(correctionOf(TOWN, forecastOf(2), AROUND, [])).toBeUndefined();
    });
  });

  describe('When the forecast is put right', () => {
    const correction = { at: at(9).getTime() / CONSTANTS.SECOND_MS, degrees: -3, stations: 4 };

    it('Then the temperature of now changes by all of it, and the ones after by less and less', () => {
      expect.assertions(2);

      const { current, hours } = correctedForecast(sampleForecast(), correction);

      expect(current.temperature).toBeCloseTo(1.72, 1);
      expect([9, 15, 33].map(hour => hours[hour]?.temperature)).toEqual([
        expect.closeTo(5.4),
        expect.closeTo(8.4 - 3 / Math.E),
        expect.closeTo(8.35, 1),
      ]);
    });

    it('Then how it feels moves as much, and stays unknown where it was', () => {
      expect.assertions(2);

      const { current, hours } = correctedForecast(
        sampleForecast(index => (index === 10 ? { feels: null } : {})),
        correction,
      );

      expect([current, ...hours.slice(9, 11)].map(({ feels }) => feels)).toEqual([
        expect.closeTo(2.4 - 4.6 + (current.temperature ?? 0)),
        expect.closeTo(6.4 - 8.4 + (hours[9]?.temperature ?? 0)),
        null,
      ]);
      // An older release has not saved it.
      expect(correctedForecast({ ...sampleForecast(), hours: [{ at: 0, ...OLD_MEASURES }] }, correction).hours).toEqual(
        [{ at: 0, ...OLD_MEASURES, temperature: expect.closeTo(8.4) as number }],
      );
    });

    it('Then the lowest and the highest of the day move as its hours do, and the ones of the next days stay', () => {
      expect.assertions(3);
      // Colder until noon, and warmer after it: the correction reaches the lowest whole, and the highest a third.
      const forecast = sampleForecast(index => ({ temperature: index % 24 < 12 ? 1.5 : 9.4 }));

      const [today, , later] = correctedForecast(forecast, correction).days;

      expect(today?.low).toBeCloseTo(-1.5);
      expect(today?.high).toBeCloseTo(9.4 - 3 * Math.exp(-14 / 6));
      expect(later).toMatchObject({ low: expect.closeTo(1.5) as number, high: expect.closeTo(9.4) as number });
    });

    it('Then the first hour of the day after is not of this one', () => {
      expect.assertions(1);
      // Tomorrow begins with a frost, which has nothing to do with the lowest of today.
      const forecast = sampleForecast(index => ({ temperature: [1.5, 9.4][Math.floor((index % 24) / 12)] ?? null }));
      const [midnight] = forecast.hours.slice(24);
      if (midnight) midnight.temperature = -8;

      expect(correctedForecast(forecast, correction).days[0]?.low).toBeCloseTo(-1.5);
    });

    it('Then a day whose hours nobody knows keeps its lowest and its highest', () => {
      expect.assertions(1);
      const forecast = sampleForecast(() => ({ temperature: null }));

      expect(correctedForecast(forecast, correction).days).toEqual(forecast.days);
    });

    it('Then the sky, the rain and what nobody knows stay as they are', () => {
      expect.assertions(3);
      const forecast = sampleForecast(
        () => ({ temperature: null, feels: null }),
        () => ({ low: null, high: null }),
      );

      const { hours, days } = correctedForecast(forecast, correction);

      expect(hours).toEqual(forecast.hours);
      expect(days).toEqual(forecast.days);
      expect(
        correctedForecast(
          sampleForecast(undefined, () => ({ low: null, high: null })),
          correction,
        ).days[0],
      ).toMatchObject({ low: null, high: null });
    });
  });
});
