import { type Mock, beforeEach, describe, expect, it, vi } from 'vitest';
import { logger } from '@helpers';
import { openMeteoIntegration, photonIntegration } from '@integrations';
import { type Place, ServiceUnavailableError } from '@models';
import { placeRepository } from '@repositories';
import { PlaceService, weatherService } from '@services';
import { CITY, HERE, POSITION, TOWN } from '../mocks/place.mock.ts';
import { at } from '../support/sample-weather.ts';

// The repository, the search and the weather are replaced here, at the service's edge.
describe('Given the place service', () => {
  it('Then a search looks for the name without the spaces around it', async () => {
    expect.assertions(2);
    const search = vi.spyOn(openMeteoIntegration, 'search').mockResolvedValue([TOWN]);

    await expect(new PlaceService().search(' Borgo ')).resolves.toEqual([TOWN]);
    expect(search).toHaveBeenCalledExactlyOnceWith('Borgo');
  });

  it('Then the last place chosen is the current one, and the others are at hand', async () => {
    expect.assertions(2);
    const list = vi.spyOn(placeRepository, 'list').mockResolvedValue([CITY, TOWN]);

    await expect(new PlaceService().list()).resolves.toEqual({ current: CITY, recent: [TOWN] });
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
    'Then a choice is kept, and its weather asked for: whether it comes (%s) or not',
    async came => {
      expect.assertions(3);
      const choose = vi.spyOn(placeRepository, 'choose').mockResolvedValue();
      const refresh = vi.spyOn(weatherService, 'refresh').mockResolvedValue(came);

      await new PlaceService().choose(TOWN, at(9));

      expect(choose).toHaveBeenCalledExactlyOnceWith(TOWN, at(9));
      expect(refresh).toHaveBeenCalledExactlyOnceWith(TOWN, at(9));
      expect(choose.mock.invocationCallOrder[0]).toBeLessThan(refresh.mock.invocationCallOrder[0] ?? 0);
    },
  );

  describe('When a device says where it is', () => {
    let choose: Mock<PlaceService['choose']>;
    let timeZone: Mock<typeof openMeteoIntegration.timeZone>;
    let nameAt: Mock<typeof photonIntegration.nameAt>;

    /** Writes the report for a place, or for none. */
    const reportFor = (current: Place | undefined): void => {
      vi.spyOn(placeRepository, 'list').mockResolvedValue(current ? [current] : []);
    };

    beforeEach(() => {
      choose = vi.spyOn(PlaceService.prototype, 'choose').mockResolvedValue();
      timeZone = vi.spyOn(openMeteoIntegration, 'timeZone').mockResolvedValue(HERE.timeZone);
      nameAt = vi.spyOn(photonIntegration, 'nameAt').mockResolvedValue(HERE.name);
    });

    it.each([
      ['there was none', undefined],
      ['it was for a town, however near', { ...TOWN, latitude: 43.79, longitude: 11.2 }],
      ['it was for a point two kilometres away', { ...HERE, id: HERE.id - 3, longitude: 11.23 }],
      ['nobody could name that point', { ...HERE, name: 'qui' }],
    ])('Then the report is for that point, by the name of its town, if %s', async (_case, current) => {
      expect.assertions(1);
      reportFor(current);

      await new PlaceService().follow(POSITION, at(9));

      expect(choose).toHaveBeenCalledExactlyOnceWith(HERE, at(9));
    });

    it('Then nobody outside gets the exact point', async () => {
      expect.assertions(2);
      reportFor(undefined);

      await new PlaceService().follow(POSITION, at(9));

      expect(timeZone).toHaveBeenCalledExactlyOnceWith({ latitude: 43.79, longitude: 11.2 });
      expect(nameAt).toHaveBeenCalledExactlyOnceWith({ latitude: 43.79, longitude: 11.2 });
    });

    it('Then nothing changes, and nobody is asked, when it has not moved', async () => {
      expect.assertions(3);
      reportFor({ ...HERE, id: HERE.id - 2, longitude: 11.22 });

      await new PlaceService().follow(POSITION, at(9));

      expect(choose).not.toHaveBeenCalled();
      expect(timeZone).not.toHaveBeenCalled();
      expect(nameAt).not.toHaveBeenCalled();
    });

    it.each([
      ['has no name', async (): Promise<null> => Promise.resolve(null), 0],
      [
        'is not named, because nobody answers',
        async (): Promise<null> => Promise.reject(new ServiceUnavailableError('Photon does not answer (TimeoutError)')),
        1,
      ],
    ])('Then a point that %s is where the person is all the same', async (_case, answer, warnings) => {
      expect.assertions(2);
      const warn = vi.spyOn(logger, 'warn');
      reportFor(undefined);
      nameAt.mockImplementation(answer);

      await new PlaceService().follow(POSITION, at(9));

      expect(choose).toHaveBeenCalledExactlyOnceWith({ ...HERE, name: 'qui' }, at(9));
      expect(warn).toHaveBeenCalledTimes(warnings);
    });

    it('Then the report stays where it was when nobody says which hour it is there', async () => {
      expect.assertions(2);
      reportFor(TOWN);
      timeZone.mockRejectedValue(new ServiceUnavailableError('Open-Meteo does not answer (TimeoutError)'));

      await expect(new PlaceService().follow(POSITION, at(9))).rejects.toBeInstanceOf(ServiceUnavailableError);
      expect(choose).not.toHaveBeenCalled();
    });
  });
});
