import { type Mock, beforeEach, describe, expect, it, vi } from 'vitest';
import { PhotonIntegration } from '@integrations';
import { ServiceUnavailableError } from '@models';
import { TOWN } from '../mocks/place.mock.ts';

describe('Given Photon', () => {
  let asked: Mock<typeof fetch>;

  /** Makes it answer with these things, one for each request; with nothing when one is left out. */
  const answer = (...things: (Record<string, string> | undefined)[]): void => {
    for (const properties of things) {
      const features = properties === undefined ? [] : [{ type: 'Feature', properties }];
      asked.mockResolvedValueOnce(Response.json({ type: 'FeatureCollection', features }));
    }
  };

  /** What it was asked with, for each request. */
  const queries = (): [string, string][][] => asked.mock.calls.map(([url]) => [...(url as URL).searchParams]);

  beforeEach(() => {
    asked = vi.spyOn(globalThis, 'fetch');
  });

  it('Then it gets the point alone, and a thing in a town says which town', async () => {
    expect.assertions(3);
    answer({ name: 'Bar Sport', city: 'Borgo', county: 'Provincia', state: 'Regione' });

    await expect(new PhotonIntegration().nameAt(TOWN)).resolves.toBe('Borgo');

    const url = asked.mock.calls[0]?.[0] as URL;
    expect(`${url.origin}${url.pathname}`).toBe('https://photon.komoot.io/reverse');
    expect(queries()).toEqual([
      [
        ['lat', '43.8'],
        ['lon', '11.25'],
        ['limit', '1'],
        ['lang', 'default'],
      ],
    ]);
  });

  it('Then far from the towns the nearest place with a name is looked for, a few kilometres around', async () => {
    expect.assertions(2);
    answer({ name: 'Rifugio', county: 'Provincia' }, { name: 'Passo Alto', county: 'Provincia' });

    await expect(new PhotonIntegration().nameAt(TOWN)).resolves.toBe('Passo Alto');
    expect(queries()[1]).toEqual([
      ['lat', '43.8'],
      ['lon', '11.25'],
      ['limit', '1'],
      ['lang', 'default'],
      ['osm_tag', 'place'],
      ['radius', '3'],
      ['layer', 'city'],
      ['layer', 'district'],
      ['layer', 'locality'],
    ]);
  });

  it.each([
    ['its district', { name: 'Rifugio', county: 'Provincia', state: 'Regione' }, 'Provincia'],
    ['its region', { name: 'Rifugio', state: 'Regione' }, 'Regione'],
    ['nothing', { name: 'Rifugio' }, null],
  ])('Then where nothing around has a name there is %s', async (_case, thing, name) => {
    expect.assertions(1);
    answer(thing, undefined);

    await expect(new PhotonIntegration().nameAt(TOWN)).resolves.toBe(name);
  });

  it('Then at sea there is no name, and it is asked once', async () => {
    expect.assertions(2);
    answer(undefined);

    await expect(new PhotonIntegration().nameAt(TOWN)).resolves.toBeNull();
    expect(asked).toHaveBeenCalledOnce();
  });

  it('Then a name in other letters is asked for in English', async () => {
    expect.assertions(2);
    answer({ city: '東京都' }, { city: 'Tokyo' });

    await expect(new PhotonIntegration().nameAt(TOWN)).resolves.toBe('Tokyo');
    expect(queries()[1]).toContainEqual(['lang', 'en']);
  });

  it('Then letters with signs on them are ours too', async () => {
    expect.assertions(2);
    answer({ city: 'Þórshöfn' });

    await expect(new PhotonIntegration().nameAt(TOWN)).resolves.toBe('Þórshöfn');
    expect(asked).toHaveBeenCalledOnce();
  });

  it.each([
    ['an error', new Response('Too many requests', { status: 429 }), 'Photon answered with an error (status 429)'],
    ['a page', new Response('<html></html>'), 'Photon answered something else than what was asked'],
    ['another shape', Response.json({ features: 'none' }), 'Photon answered something else than what was asked'],
  ])('Then %s stops there', async (_case, response, message) => {
    expect.assertions(1);
    asked.mockResolvedValue(response);

    await expect(new PhotonIntegration().nameAt(TOWN)).rejects.toThrow(new ServiceUnavailableError(message));
  });
});
