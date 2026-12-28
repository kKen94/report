import { describe, expect, it, vi } from 'vitest';
import { openMeteoIntegration } from '@integrations';
import { placeRepository } from '@repositories';
import { PlaceService, kitchenService, weatherService } from '@services';
import { TOWN } from '../mocks/place.mock.ts';
import { at } from '../support/sample-weather.ts';

// The repository, the search and the weather are replaced here, at the service's edge.
describe('Given the place service', () => {
  const city = { ...TOWN, id: 2, name: 'Città' };

  it('Then a search looks for the name without the spaces around it', async () => {
    expect.assertions(2);
    const search = vi.spyOn(openMeteoIntegration, 'search').mockResolvedValue([TOWN]);

    await expect(new PlaceService().search(' Borgo ')).resolves.toEqual([TOWN]);
    expect(search).toHaveBeenCalledExactlyOnceWith('Borgo');
  });

  it('Then the last place chosen is the current one, and the others are at hand', async () => {
    expect.assertions(2);
    const list = vi.spyOn(placeRepository, 'list').mockResolvedValue([city, TOWN]);

    await expect(new PlaceService().list()).resolves.toEqual({ current: city, recent: [TOWN] });
    expect(list).toHaveBeenCalledExactlyOnceWith(6);
  });

  it('Then before any choice there is no place', async () => {
    expect.assertions(1);
    vi.spyOn(placeRepository, 'list').mockResolvedValue([]);

    await expect(new PlaceService().list()).resolves.toEqual({ current: null, recent: [] });
  });

  it.each([
    ['of the place', [{ ...TOWN, timeZone: 'Asia/Tokyo' }, TOWN], 'Asia/Tokyo'],
    ['in Rome, before any choice', [], 'Europe/Rome'],
  ])('Then the hour is the one %s', async (_case, places, timeZone) => {
    expect.assertions(1);
    vi.spyOn(placeRepository, 'list').mockResolvedValue(places);

    await expect(new PlaceService().timeZone()).resolves.toBe(timeZone);
  });

  it.each([true, false])(
    'Then a choice is kept, and its weather and its day at table asked for: whether the weather comes (%s) or not',
    async came => {
      expect.assertions(4);
      const choose = vi.spyOn(placeRepository, 'choose').mockResolvedValue();
      const refresh = vi.spyOn(weatherService, 'refresh').mockResolvedValue(came);
      const askMenu = vi.spyOn(kitchenService, 'refresh').mockResolvedValue();

      await new PlaceService().choose(TOWN, at(9));

      expect(choose).toHaveBeenCalledExactlyOnceWith(TOWN, at(9));
      expect(refresh).toHaveBeenCalledExactlyOnceWith(TOWN, at(9));
      expect(askMenu).toHaveBeenCalledExactlyOnceWith('Europe/Rome', at(9));
      expect(choose.mock.invocationCallOrder[0]).toBeLessThan(refresh.mock.invocationCallOrder[0] ?? 0);
    },
  );
});
