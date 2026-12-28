import { beforeEach, describe, expect, it, vi } from 'vitest';
import { openMeteoIntegration } from '@integrations';
import { BadRequestError, NotFoundError, type Trip } from '@models';
import { tripRepository } from '@repositories';
import { TripService, placeService } from '@services';
import { ISLAND, TOWN } from '../mocks/place.mock.ts';
import { CABIN, HUT, INN, NEW_TRIP, TRIP_DRAFT } from '../mocks/trip.mock.ts';
import { at } from '../support/sample-weather.ts';

// The repository, the search and the place are replaced here, at the service's edge.
describe('Given the trip service', () => {
  const service = new TripService();
  const saved: Trip = { id: 1, ...NEW_TRIP };

  beforeEach(() => {
    vi.spyOn(placeService, 'timeZone').mockResolvedValue('Europe/Rome');
    vi.spyOn(openMeteoIntegration, 'place').mockResolvedValue(ISLAND);
    vi.spyOn(tripRepository, 'change').mockImplementation(async (id, changed) =>
      Promise.resolve().then(() => ({ id, ...changed(saved) })),
    );
    vi.spyOn(tripRepository, 'add').mockResolvedValue({ trip: saved, isNew: true });
  });

  describe('When they are listed', () => {
    it('Then the ones over are left out by the day it is there, where the person is', async () => {
      expect.assertions(2);
      const list = vi.spyOn(tripRepository, 'list').mockResolvedValue([saved]);

      await expect(service.list(at(18))).resolves.toEqual([saved]);

      vi.mocked(placeService.timeZone).mockResolvedValue('Asia/Tokyo');
      await service.list(at(18));

      expect(list.mock.calls).toEqual([['2027-01-04'], ['2027-01-05']]);
    });
  });

  describe('When one is added', () => {
    it('Then it is written with its place whole, without the spaces around, and the stays in order', async () => {
      expect.assertions(3);
      const stays = [HUT, { ...INN, name: ' Locanda del Porto ', where: ' Via del Porto 3 ', note: ' Chiavi al bar ' }];

      await expect(
        service.add({ ...TRIP_DRAFT, name: ' Giro dell’isola ', note: ' Prenotazione ABC123 ', stays }, at(9)),
      ).resolves.toBe(saved);
      expect(openMeteoIntegration.place).toHaveBeenCalledExactlyOnceWith(3);
      expect(tripRepository.add).toHaveBeenCalledExactlyOnceWith(NEW_TRIP);
    });

    it('Then one that breaks a rule is refused before the place is asked for, and not written', async () => {
      expect.assertions(4);
      const over = { ...TRIP_DRAFT, firstDay: '2027-01-02', lastDay: '2027-01-03', stays: [] };

      await expect(service.add(over, at(0.5))).rejects.toBeInstanceOf(BadRequestError);
      await expect(service.add(over, at(0.5))).rejects.toThrow('lastDay is 2027-01-03, which has gone by');
      expect(openMeteoIntegration.place).not.toHaveBeenCalled();
      expect(tripRepository.add).not.toHaveBeenCalled();
    });

    it('Then one to a place that is not there is not written', async () => {
      expect.assertions(2);
      vi.mocked(openMeteoIntegration.place).mockRejectedValue(new NotFoundError('There is no place with the id 3'));

      await expect(service.add(TRIP_DRAFT, at(9))).rejects.toThrow('There is no place with the id 3');
      expect(tripRepository.add).not.toHaveBeenCalled();
    });

    it.each([
      ['with nothing more', { note: null, stays: [] }, { note: 'Prenotazione ABC123', stays: [INN, HUT] }],
      ['with something new', { note: 'Altro', stays: [HUT] }, { note: 'Altro', stays: [INN, HUT] }],
      [
        'with one more place to sleep',
        { note: null, stays: [CABIN] },
        { note: 'Prenotazione ABC123', stays: [INN, HUT, CABIN] },
      ],
      [
        'with one written better',
        { note: null, stays: [{ ...INN, name: 'LOCANDA del porto', note: 'PIN 11' }] },
        { note: 'Prenotazione ABC123', stays: [{ ...INN, name: 'LOCANDA del porto', note: 'PIN 11' }, HUT] },
      ],
    ])('Then the same one again %s is written over the one there is', async (_case, told, written) => {
      expect.assertions(2);
      vi.mocked(tripRepository.add).mockResolvedValue({ trip: saved, isNew: false });

      const again = { ...TRIP_DRAFT, lastDay: '2027-02-12', ...told };

      await expect(service.add(again, at(9))).resolves.toEqual({ ...saved, lastDay: '2027-02-12', ...written });
      expect(tripRepository.change).toHaveBeenCalledTimes(1);
    });

    it('Then the same one again, while another change is written, keeps what that has written', async () => {
      expect.assertions(2);
      vi.mocked(tripRepository.add).mockResolvedValue({ trip: saved, isNew: false });
      // Between the two steps somebody has booked the cabin.
      vi.mocked(tripRepository.change).mockImplementation(async (id, changed) =>
        Promise.resolve({ id, ...changed({ ...saved, stays: [CABIN] }) }),
      );

      await expect(service.add({ ...TRIP_DRAFT, stays: [HUT] }, at(9))).resolves.toMatchObject({ stays: [CABIN, HUT] });
      expect(openMeteoIntegration.place).toHaveBeenCalledTimes(1);
    });

    it('Then a new end that leaves out a stay there is already is refused', async () => {
      expect.assertions(1);
      vi.mocked(tripRepository.add).mockResolvedValue({ trip: saved, isNew: false });

      await expect(service.add({ ...TRIP_DRAFT, lastDay: '2027-02-10', stays: [] }, at(9))).rejects.toThrow(
        'stays.1.to is 2027-02-11, out of the days of the trip',
      );
    });
  });

  describe('When one is changed', () => {
    it.each([
      ['nothing', {}, {}],
      ['the name', { name: ' Giro ' }, { name: 'Giro' }],
      ['the note', { note: null }, { note: null }],
      [
        'the days',
        { firstDay: '2027-02-05', lastDay: '2027-02-12' },
        { firstDay: '2027-02-05', lastDay: '2027-02-12' },
      ],
      ['the stays', { stays: [HUT] }, { stays: [HUT] }],
    ])('Then only what is given is, and the place is not asked for again: %s', async (_case, changes, written) => {
      expect.assertions(2);

      await expect(service.change(1, changes, at(9))).resolves.toEqual({ ...saved, ...written });
      expect(openMeteoIntegration.place).not.toHaveBeenCalled();
    });

    it('Then a new place is written whole', async () => {
      expect.assertions(2);
      vi.mocked(openMeteoIntegration.place).mockResolvedValue(TOWN);

      await expect(service.change(1, { placeId: 1 }, at(9))).resolves.toEqual({ ...saved, place: TOWN });
      expect(openMeteoIntegration.place).toHaveBeenCalledExactlyOnceWith(1);
    });

    it('Then one that is over can be put right, but not given an end that has gone by', async () => {
      expect.assertions(2);
      const later = new Date('2027-02-20T09:00:00Z');

      await expect(service.change(1, { note: 'Che bello' }, later)).resolves.toMatchObject({ note: 'Che bello' });
      await expect(service.change(1, { lastDay: '2027-02-12' }, later)).rejects.toThrow(
        'lastDay is 2027-02-12, which has gone by: it cannot be before 2027-02-20',
      );
    });

    it('Then a wrong change is refused, and nothing is written', async () => {
      expect.assertions(1);

      await expect(service.change(1, { firstDay: '2027-02-07' }, at(9))).rejects.toThrow(
        'stays.0.from is 2027-02-06, out of the days of the trip',
      );
    });
  });

  describe('When one is taken out', () => {
    it('Then it is the one that was there', async () => {
      expect.assertions(1);
      vi.spyOn(tripRepository, 'remove').mockResolvedValue(saved);

      await expect(service.remove(1)).resolves.toBe(saved);
    });
  });

  describe('When there is none with the id', () => {
    it('Then every change says so', async () => {
      expect.assertions(3);
      vi.mocked(tripRepository.change).mockResolvedValue(null);
      vi.spyOn(tripRepository, 'remove').mockResolvedValue(null);

      await expect(service.change(9, {})).rejects.toBeInstanceOf(NotFoundError);
      await expect(service.change(9, {})).rejects.toThrow('There is no trip with the id 9');
      await expect(service.remove(9)).rejects.toThrow('There is no trip with the id 9');
    });
  });

  it('Then the day it is now is read from the clock, when nobody says another', async () => {
    expect.assertions(2);
    vi.useFakeTimers({ now: at(9) });
    const list = vi.spyOn(tripRepository, 'list').mockResolvedValue([]);

    await expect(service.add(TRIP_DRAFT)).resolves.toBe(saved);
    await service.list();
    vi.useRealTimers();

    expect(list).toHaveBeenCalledExactlyOnceWith('2027-01-04');
  });
});
