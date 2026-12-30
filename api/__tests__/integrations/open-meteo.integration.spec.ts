import { type Mock, beforeEach, describe, expect, it, vi } from 'vitest';
import { OpenMeteoIntegration } from '@integrations';
import { NotFoundError, ServiceUnavailableError } from '@models';
import { FORECAST_ANSWER } from '../mocks/forecast.mock.ts';
import { ISLAND, TOWN } from '../mocks/place.mock.ts';
import { HOUR, POINTS_ANSWER, SIX } from '../mocks/station.mock.ts';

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
      answer(FORECAST_ANSWER);

      await new OpenMeteoIntegration().forecast(TOWN);

      expect(`${address().origin}${address().pathname}`).toBe('https://api.open-meteo.com/v1/forecast');
      expect(Object.fromEntries(address().searchParams)).toEqual({
        latitude: '43.8',
        longitude: '11.25',
        timezone: 'Europe/Rome',
        timeformat: 'unixtime',
        forecast_days: '7',
        current:
          'temperature_2m,weather_code,cloud_cover,apparent_temperature,relative_humidity_2m,wind_speed_10m,' +
          'wind_direction_10m',
        hourly:
          'temperature_2m,weather_code,cloud_cover,precipitation_probability,wind_gusts_10m,apparent_temperature,' +
          'relative_humidity_2m,wind_speed_10m,wind_direction_10m,precipitation,snowfall,uv_index',
        daily: 'temperature_2m_min,temperature_2m_max,sunrise,sunset,daylight_duration',
      });
    });

    it('Then what it says leaves in the api’s own shape, and what it does not know stays unknown', async () => {
      expect.assertions(1);
      answer(FORECAST_ANSWER);

      await expect(new OpenMeteoIntegration().forecast(TOWN)).resolves.toEqual({
        current: {
          at: 1_799_053_200,
          code: 3,
          clouds: 100,
          temperature: 4.6,
          feels: 1.8,
          humidity: 84,
          wind: 9.4,
          windFrom: 305,
        },
        hours: [
          {
            at: 1_799_017_200,
            code: 3,
            clouds: 100,
            temperature: 3.1,
            feels: 0.4,
            humidity: 88,
            wind: 7.2,
            windFrom: 310,
            chance: 0,
            rain: 0,
            snow: null,
            gusts: 31.7,
            uv: 0,
          },
          {
            at: 1_799_020_800,
            code: 61,
            clouds: 95,
            temperature: null,
            feels: -1.2,
            humidity: null,
            wind: 11,
            windFrom: null,
            chance: 55,
            rain: 0.3,
            snow: 0.21,
            gusts: null,
            uv: null,
          },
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
      const none = Object.fromEntries(Object.keys(FORECAST_ANSWER.hourly).map(measure => [measure, []]));
      const nothing = {
        temperature_2m_min: [],
        temperature_2m_max: [],
        sunrise: [],
        sunset: [],
        daylight_duration: [],
      };
      answer({ ...FORECAST_ANSWER, hourly: { ...none, time: [1] }, daily: { time: [1], ...nothing } });

      await expect(new OpenMeteoIntegration().forecast(TOWN)).resolves.toMatchObject({
        hours: [
          {
            at: 1,
            code: null,
            clouds: null,
            temperature: null,
            feels: null,
            humidity: null,
            wind: null,
            windFrom: null,
            chance: null,
            rain: null,
            snow: null,
            gusts: null,
            uv: null,
          },
        ],
        days: [{ at: 1, low: null, high: null, sunrise: null, sunset: null, daylight: null }],
      });
    });

    it.each([
      ['the page of an error', '<html>Bad gateway</html>'],
      ['another shape', { reason: 'Daily API request limit exceeded', error: true }],
      ['no hours at all', { ...FORECAST_ANSWER, hourly: { ...FORECAST_ANSWER.hourly, time: [] } }],
    ])('Then %s is not taken for a forecast', async (_case, body) => {
      expect.assertions(2);
      answer(body);

      const failure = new OpenMeteoIntegration().forecast(TOWN);

      await expect(failure).rejects.toBeInstanceOf(ServiceUnavailableError);
      await expect(failure).rejects.toThrow('Open-Meteo answered something else than what was asked');
    });
  });

  describe('When it is asked for the temperatures at some points', () => {
    it('Then it gets them all in one request, for the hours a measure can be in', async () => {
      expect.assertions(2);
      answer(POINTS_ANSWER);

      await new OpenMeteoIntegration().temperatures([TOWN, ISLAND]);

      expect(`${address().origin}${address().pathname}`).toBe('https://api.open-meteo.com/v1/forecast');
      expect(Object.fromEntries(address().searchParams)).toEqual({
        latitude: '43.8,38.7',
        longitude: '11.25,-27.2',
        timeformat: 'unixtime',
        past_hours: '3',
        forecast_hours: '2',
        hourly: 'temperature_2m',
      });
    });

    it('Then each has its height and its hours, and what it does not know stays unknown', async () => {
      expect.assertions(1);
      answer(POINTS_ANSWER);

      await expect(new OpenMeteoIntegration().temperatures([TOWN, ISLAND])).resolves.toEqual([
        {
          elevation: 52,
          hours: [
            { at: SIX, temperature: 3.5 },
            { at: SIX + HOUR, temperature: 4 },
          ],
        },
        {
          elevation: 310,
          hours: [
            { at: SIX, temperature: 1.5 },
            { at: SIX + HOUR, temperature: null },
          ],
        },
      ]);
    });

    it('Then the answer of a single point is not taken for a list', async () => {
      expect.assertions(1);
      answer(POINTS_ANSWER[0]);

      await expect(new OpenMeteoIntegration().temperatures([TOWN])).rejects.toBeInstanceOf(ServiceUnavailableError);
    });
  });

  describe('When it is asked which hour is kept at a point', () => {
    it('Then it gets the point, and says the zone', async () => {
      expect.assertions(3);
      answer({ latitude: 38.7, longitude: -27.2, timezone: 'Atlantic/Azores', elevation: 12 });

      await expect(new OpenMeteoIntegration().timeZone(ISLAND)).resolves.toBe('Atlantic/Azores');
      expect(`${address().origin}${address().pathname}`).toBe('https://api.open-meteo.com/v1/forecast');
      expect(Object.fromEntries(address().searchParams)).toEqual({
        latitude: '38.7',
        longitude: '-27.2',
        timezone: 'auto',
      });
    });

    it.each([
      ['no zone', { latitude: 38.7 }],
      ['an empty one', { timezone: '' }],
    ])('Then an answer with %s stops there', async (_case, body) => {
      expect.assertions(1);
      answer(body);

      await expect(new OpenMeteoIntegration().timeZone(ISLAND)).rejects.toBeInstanceOf(ServiceUnavailableError);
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

    it('Then of two that would read the same and have no province, nothing more can be said', async () => {
      expect.assertions(1);
      const town = { name: 'Borgo', latitude: 43.8, longitude: 11.2, timezone: 'Europe/Rome' };
      answer({ results: [1, 2].map(id => ({ ...town, id })) });

      const places = await new OpenMeteoIntegration().search('borgo');

      expect(places.map(({ area }) => area)).toEqual([null, null]);
    });

    it.each(['PCLI', 'ADM1'])('Then what is not a place to arrive at is left out: %s', async code => {
      expect.assertions(1);
      const middle = { name: 'Austria', latitude: 47.3, longitude: 13.3, timezone: 'Europe/Vienna' };
      answer({
        results: [
          { ...middle, id: 1, feature_code: code },
          { ...middle, id: 2, feature_code: 'PPL' },
        ],
      });

      const places = await new OpenMeteoIntegration().search('austria');

      expect(places.map(({ id }) => id)).toEqual([2]);
    });

    it('Then a name of nowhere has no places', async () => {
      expect.assertions(1);
      answer({ generationtime_ms: 0.5 });

      await expect(new OpenMeteoIntegration().search('Xyzzy')).resolves.toEqual([]);
    });
  });

  describe('When it is asked for a place by its number', () => {
    it('Then it gets the number alone, and gives the place that has it', async () => {
      expect.assertions(3);
      answer({
        id: 3,
        name: 'Isola',
        latitude: 38.7,
        longitude: -27.2,
        timezone: 'Atlantic/Azores',
        admin1: 'Arcipelago',
        admin2: 'Isola',
      });

      await expect(new OpenMeteoIntegration().place(3)).resolves.toEqual(ISLAND);
      expect(`${address().origin}${address().pathname}`).toBe('https://geocoding-api.open-meteo.com/v1/get');
      expect(Object.fromEntries(address().searchParams)).toEqual({ id: '3', language: 'it', format: 'json' });
    });

    it.each([
      ['a number of no place', new Response('{"error":true,"reason":"Location ID not found."}', { status: 400 })],
      ['a place with no hour', new Response('{"id":3,"name":"Oceano","latitude":0,"longitude":0}')],
    ])('Then %s is not a place to go to', async (_case, response) => {
      expect.assertions(2);
      asked.mockResolvedValue(response);

      const asking = new OpenMeteoIntegration().place(3);

      await expect(asking).rejects.toBeInstanceOf(NotFoundError);
      await expect(asking).rejects.toThrow('There is no place with the id 3');
    });

    it('Then when it fails, the error names it, and it was asked for its data', async () => {
      expect.assertions(2);
      asked.mockResolvedValue(new Response('Bad gateway', { status: 502 }));

      await expect(new OpenMeteoIntegration().place(3)).rejects.toThrow(
        'Open-Meteo answered with an error (status 502)',
      );
      expect(asked.mock.calls[0]?.[1]?.headers).toMatchObject({ Accept: 'application/json' });
    });
  });
});
