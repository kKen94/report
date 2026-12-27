import { type Mock, beforeEach, describe, expect, it, vi } from 'vitest';
import { OpenMeteoIntegration } from '@integrations';
import { ServiceUnavailableError } from '@models';
import { TOWN } from '../support/sample-weather.ts';

/** What Open-Meteo answers with for two hours and a day, as it does with `timeformat=unixtime`. */
const FORECAST = {
  latitude: 43.8,
  current: { time: 1_799_053_200, interval: 900, temperature_2m: 4.6, weather_code: 3, cloud_cover: 100 },
  hourly: {
    time: [1_799_017_200, 1_799_020_800],
    temperature_2m: [3.1, null],
    weather_code: [3, 61],
    cloud_cover: [100, 95],
    precipitation_probability: [0, 55],
  },
  daily: {
    time: [1_799_017_200],
    temperature_2m_min: [1.2],
    temperature_2m_max: [7.9],
    sunrise: [1_799_045_220],
    sunset: [1_799_077_800],
    daylight_duration: [32_580.5],
  },
};

describe('Given Open-Meteo', () => {
  let asked: Mock<typeof fetch>;

  /** Makes it answer with a text, or with the JSON of anything else. */
  const answer = (body: unknown): void => {
    asked.mockResolvedValue(new Response(typeof body === 'string' ? body : JSON.stringify(body)));
  };

  /** The address it was asked at. */
  const address = (): URL => asked.mock.calls[0]?.[0] as URL;

  beforeEach(() => {
    asked = vi.spyOn(globalThis, 'fetch');
  });

  describe('When it is asked for the weather of a place', () => {
    it('Then it gets the point on the map and the zone, with every moment in seconds', async () => {
      expect.assertions(2);
      answer(FORECAST);

      await new OpenMeteoIntegration().forecast(TOWN);

      expect(`${address().origin}${address().pathname}`).toBe('https://api.open-meteo.com/v1/forecast');
      expect(Object.fromEntries(address().searchParams)).toEqual({
        latitude: '43.8',
        longitude: '11.25',
        timezone: 'Europe/Rome',
        timeformat: 'unixtime',
        forecast_days: '7',
        current: 'temperature_2m,weather_code,cloud_cover',
        hourly: 'temperature_2m,weather_code,cloud_cover,precipitation_probability',
        daily: 'temperature_2m_min,temperature_2m_max,sunrise,sunset,daylight_duration',
      });
    });

    it('Then what it says leaves in the api’s own shape, and what it does not know stays unknown', async () => {
      expect.assertions(1);
      answer(FORECAST);

      await expect(new OpenMeteoIntegration().forecast(TOWN)).resolves.toEqual({
        current: { at: 1_799_053_200, code: 3, clouds: 100, temperature: 4.6 },
        hours: [
          { at: 1_799_017_200, code: 3, clouds: 100, temperature: 3.1, chance: 0 },
          { at: 1_799_020_800, code: 61, clouds: 95, temperature: null, chance: 55 },
        ],
        days: [
          {
            at: 1_799_017_200,
            low: 1.2,
            high: 7.9,
            sunrise: 1_799_045_220,
            sunset: 1_799_077_800,
            daylight: 32_580.5,
          },
        ],
      });
    });

    it('Then a list shorter than the hours, or than the days, leaves the rest unknown', async () => {
      expect.assertions(1);
      const none = { temperature_2m: [], weather_code: [], cloud_cover: [], precipitation_probability: [] };
      const nothing = {
        temperature_2m_min: [],
        temperature_2m_max: [],
        sunrise: [],
        sunset: [],
        daylight_duration: [],
      };
      answer({ ...FORECAST, hourly: { time: [1], ...none }, daily: { time: [1], ...nothing } });

      await expect(new OpenMeteoIntegration().forecast(TOWN)).resolves.toMatchObject({
        hours: [{ at: 1, code: null, clouds: null, temperature: null, chance: null }],
        days: [{ at: 1, low: null, high: null, sunrise: null, sunset: null, daylight: null }],
      });
    });

    it.each([
      ['the page of an error', '<html>Bad gateway</html>'],
      ['another shape', { reason: 'Daily API request limit exceeded', error: true }],
      ['no hours at all', { ...FORECAST, hourly: { ...FORECAST.hourly, time: [] } }],
    ])('Then %s is not taken for a forecast', async (_case, body) => {
      expect.assertions(2);
      answer(body);

      const failure = new OpenMeteoIntegration().forecast(TOWN);

      await expect(failure).rejects.toBeInstanceOf(ServiceUnavailableError);
      await expect(failure).rejects.toThrow('Open-Meteo answered something else than what was asked');
    });
  });

  describe('When it is asked for a place by its name', () => {
    it('Then it gets the name alone, and gives the places with what tells one from the other', async () => {
      expect.assertions(3);
      answer({
        results: [
          {
            id: 2_965_140,
            name: 'Cork',
            latitude: 51.9,
            longitude: -8.5,
            timezone: 'Europe/Dublin',
            admin1: 'Munster',
            country: 'Irlanda',
          },
          { id: 1, name: 'Monaco', latitude: 43.7, longitude: 7.4, timezone: 'Europe/Monaco', country: 'Monaco' },
          { id: 2, name: 'Oceano', latitude: 0, longitude: 0 },
        ],
      });

      await expect(new OpenMeteoIntegration().search('Cork & co')).resolves.toEqual([
        {
          id: 2_965_140,
          name: 'Cork',
          area: 'Munster, Irlanda',
          latitude: 51.9,
          longitude: -8.5,
          timeZone: 'Europe/Dublin',
        },
        { id: 1, name: 'Monaco', area: null, latitude: 43.7, longitude: 7.4, timeZone: 'Europe/Monaco' },
      ]);
      expect(address().hostname).toBe('geocoding-api.open-meteo.com');
      expect(Object.fromEntries(address().searchParams)).toEqual({
        name: 'Cork & co',
        count: '6',
        language: 'it',
        format: 'json',
      });
    });

    it('Then of two places that would read the same the second says its province too', async () => {
      expect.assertions(1);
      const town = { name: 'Firenze', latitude: 43.8, longitude: 11.2, timezone: 'Europe/Rome', country: 'Italia' };
      answer({
        results: [
          { ...town, id: 1, admin1: 'Toscana', admin2: 'Città Metropolitana di Firenze' },
          { ...town, id: 2, admin1: 'Piemonte', admin2: 'Provincia di Asti' },
          { ...town, id: 3, admin1: 'Toscana', admin2: 'Arezzo' },
        ],
      });

      const places = await new OpenMeteoIntegration().search('firenze');

      expect(places.map(({ area }) => area)).toEqual([
        'Toscana, Italia',
        'Piemonte, Italia',
        'Arezzo, Toscana, Italia',
      ]);
    });

    it('Then a name of nowhere has no places', async () => {
      expect.assertions(1);
      answer({ generationtime_ms: 0.5 });

      await expect(new OpenMeteoIntegration().search('Xyzzy')).resolves.toEqual([]);
    });
  });
});
