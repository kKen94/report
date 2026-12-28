import { type Mock, beforeEach, describe, expect, it, vi } from 'vitest';
import { MeteoHubIntegration } from '@integrations';
import { ServiceUnavailableError } from '@models';
import { TOWN } from '../mocks/place.mock.ts';
import { SIX, STATIONS_ANSWER } from '../mocks/station.mock.ts';
import { at } from '../support/sample-weather.ts';

describe('Given Meteo-Hub', () => {
  let asked: Mock<typeof fetch>;

  /** Makes it answer with a text, or with the JSON of anything else. */
  const answer = (body: unknown): void => {
    asked.mockResolvedValue(new Response(typeof body === 'string' ? body : JSON.stringify(body)));
  };

  beforeEach(() => {
    asked = vi.spyOn(globalThis, 'fetch');
  });

  describe('When it is asked for the temperatures around a town', () => {
    it('Then it gets the corners of the map around it, and the last two hours by the clock of Greenwich', async () => {
      expect.assertions(2);
      answer(STATIONS_ANSWER);

      await new MeteoHubIntegration().temperatures(TOWN, at(6));

      const address = asked.mock.calls[0]?.[0] as URL;
      expect(`${address.origin}${address.pathname}`).toBe('https://meteohub.agenziaitaliameteo.it/api/observations');
      expect(Object.fromEntries(address.searchParams)).toEqual({
        q:
          'reftime: >=2027-01-04 03:00,<=2027-01-04 05:00;product:B12101;timerange:254,0,0;' + 'license:CCBY_COMPLIANT',
        latmin: '43.575',
        latmax: '44.025',
        lonmin: '10.939',
        lonmax: '11.561',
      });
    });

    it('Then of each station there is the last measure it knows, in Celsius degrees', async () => {
      expect.assertions(1);
      answer(STATIONS_ANSWER);

      await expect(new MeteoHubIntegration().temperatures(TOWN, at(6))).resolves.toEqual([
        { latitude: 43.81, longitude: 11.26, at: SIX - 900, temperature: expect.closeTo(2.5) as number },
        { latitude: 43.75, longitude: 11.2, at: SIX - 1_800, temperature: expect.closeTo(1) as number },
      ]);
    });
  });

  describe('When it answers something else', () => {
    it.each([
      ['a page', '<html></html>'],
      ['another shape', { stations: [] }],
      ['a moment that is not one', JSON.stringify(STATIONS_ANSWER).replace('2027-01-04T04:30:00', 'this morning')],
    ])('Then %s is an error that says whose it is', async (_case, body) => {
      expect.assertions(2);
      answer(body);

      const error: unknown = await new MeteoHubIntegration()
        .temperatures(TOWN, at(6))
        .catch((reason: unknown) => reason);

      expect(error).toBeInstanceOf(ServiceUnavailableError);
      expect((error as Error).message).toBe('Meteo-Hub answered something else than what was asked');
    });
  });
});
