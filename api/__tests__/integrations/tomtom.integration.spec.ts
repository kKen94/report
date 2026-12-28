import { type Mock, beforeEach, describe, expect, it, vi } from 'vitest';
import { TomTomIntegration } from '@integrations';
import { NotFoundError, ServiceUnavailableError } from '@models';
import { ADDRESSES_ANSWER, BY_NINE, HOME, ROUTES_ANSWER, SETTINGS, SURGERY } from '../mocks/departure.mock.ts';
import { at } from '../support/sample-weather.ts';

describe('Given TomTom', () => {
  const { key } = SETTINGS;
  const drive = { from: HOME, to: SURGERY, arriveBy: BY_NINE };
  let asked: Mock<typeof fetch>;

  /** Makes it answer with a text, or with the JSON of anything else. */
  const answer = (body: unknown, status = 200): void => {
    asked.mockResolvedValue(new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }));
  };

  beforeEach(() => {
    asked = vi.spyOn(globalThis, 'fetch');
  });

  describe('When it is asked where an address is', () => {
    it('Then it gets the address, without what would end it, and where to look around', async () => {
      expect.assertions(3);
      answer(ADDRESSES_ANSWER);

      await expect(new TomTomIntegration().find('Via Lunga 12/A, Borgo', key, HOME)).resolves.toEqual(SURGERY);

      const address = asked.mock.calls[0]?.[0] as URL;
      expect(`${address.origin}${address.pathname}`).toBe(
        'https://api.tomtom.com/search/2/geocode/Via%20Lunga%2012%20A%2C%20Borgo.json',
      );
      expect(Object.fromEntries(address.searchParams)).toEqual({
        key,
        limit: '1',
        lat: '43.8',
        lon: '11.25',
        radius: '150000',
      });
    });

    it('Then home is looked for everywhere', async () => {
      expect.assertions(1);
      answer(ADDRESSES_ANSWER);

      await new TomTomIntegration().find(SETTINGS.home, key);

      expect(Object.fromEntries((asked.mock.calls[0]?.[0] as URL).searchParams)).toEqual({ key, limit: '1' });
    });

    it.each([
      ['it finds nothing', []],
      ['it finds a town', [{ ...ADDRESSES_ANSWER.results[0], type: 'Geography' }]],
      ['it is not sure', [{ ...ADDRESSES_ANSWER.results[0], matchConfidence: { score: 0.79 } }]],
      ['it does not say how sure it is', [{ ...ADDRESSES_ANSWER.results[0], matchConfidence: undefined }]],
    ])('Then nobody knows where it is when %s', async (_case, results) => {
      expect.assertions(1);
      answer({ ...ADDRESSES_ANSWER, results });

      await expect(new TomTomIntegration().find('Aula 3', key, HOME)).resolves.toBeNull();
    });

    it('Then a street it is sure enough of is where it says', async () => {
      expect.assertions(1);
      answer({ results: [{ ...ADDRESSES_ANSWER.results[0], type: 'Street', matchConfidence: { score: 0.8 } }] });

      await expect(new TomTomIntegration().find('Via Lunga, Borgo', key, HOME)).resolves.toEqual(SURGERY);
    });
  });

  describe('When it is asked when to leave', () => {
    it('Then it gets the two points and the hour to be there, and says when to leave and how long it takes', async () => {
      expect.assertions(3);
      answer(ROUTES_ANSWER);

      await expect(new TomTomIntegration().departure(drive, key)).resolves.toEqual({
        at: new Date(at(8).getTime() + 25.5 * 60_000),
        minutes: 25,
      });

      const address = asked.mock.calls[0]?.[0] as URL;
      expect(`${address.origin}${address.pathname}`).toBe(
        'https://api.tomtom.com/routing/1/calculateRoute/43.8,11.25:43.77,11.2/json',
      );
      expect(Object.fromEntries(address.searchParams)).toEqual({
        key,
        arriveAt: '2027-01-04T07:50:00+00:00',
        travelMode: 'car',
        traffic: 'true',
        routeRepresentation: 'summaryOnly',
      });
    });

    it('Then when it is too late the hour is in the past, counted back from how long it takes who leaves now', async () => {
      expect.assertions(2);
      answer(JSON.stringify(ROUTES_ANSWER).replace('08:25:30', '08:40:00'));
      asked.mockResolvedValueOnce(new Response('{}', { status: 400 }));

      await expect(new TomTomIntegration().departure(drive, key)).resolves.toEqual({
        at: at(8 + 25 / 60),
        minutes: 25,
      });

      expect(asked.mock.calls.map(([address]) => (address as URL).searchParams.get('arriveAt'))).toEqual([
        '2027-01-04T07:50:00+00:00',
        null,
      ]);
    });

    it('Then when there is no way, not even for who leaves now, it says so', async () => {
      expect.assertions(2);
      answer({ detailedError: { code: 'NO_ROUTE_FOUND' } }, 400);

      await expect(new TomTomIntegration().departure(drive, key)).rejects.toThrow(
        new NotFoundError('TomTom finds no way to be there in time (status 400)'),
      );

      expect(asked).toHaveBeenCalledTimes(2);
    });
  });

  describe('When it does not answer as it should', () => {
    it('Then a wrong key is an error that shows neither the key nor the address', async () => {
      expect.assertions(1);
      answer('<h1>Not authorized</h1>', 403);

      await expect(new TomTomIntegration().find(SETTINGS.home, key)).rejects.toThrow(
        new ServiceUnavailableError('TomTom answered with an error (status 403)'),
      );
    });

    it.each([
      ['a page', '<html></html>'],
      ['no way at all', { routes: [] }],
      ['an hour that is not one', JSON.stringify(ROUTES_ANSWER).replace('2027-01-04T08:25:30+01:00', 'presto')],
    ])('Then %s is an error that says whose it is, and the way is not asked for again', async (_case, body) => {
      expect.assertions(2);
      answer(body);

      await expect(new TomTomIntegration().departure(drive, key)).rejects.toThrow(
        new ServiceUnavailableError('TomTom answered something else than what was asked'),
      );
      expect(asked).toHaveBeenCalledTimes(1);
    });
  });
});
