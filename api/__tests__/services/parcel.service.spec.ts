import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestError, NotFoundError, type Parcel } from '@models';
import { parcelRepository } from '@repositories';
import { ParcelService, placeService } from '@services';
import { BOOTS, BOOTS_NEWS } from '../mocks/parcel.mock.ts';
import { sampleParcel } from '../support/sample-report.ts';
import { at } from '../support/sample-weather.ts';

// The repository and the place are replaced here, at the service's edge.
describe('Given the parcel service', () => {
  const service = new ParcelService();

  /**
   * Puts a parcel in the place of the database.
   *
   * @param there - the one that is there; `null` when there is none.
   */
  function keep(there: Parcel | null): void {
    vi.spyOn(parcelRepository, 'save').mockImplementation((_key, written) =>
      // As a transaction does: what is thrown while it is written comes out of it.
      Promise.resolve().then(() => ({ id: there?.id ?? 7, ...written(there) })),
    );
  }

  beforeEach(() => {
    vi.spyOn(placeService, 'timeZone').mockResolvedValue('Europe/Rome');
    vi.spyOn(parcelRepository, 'forget').mockResolvedValue();
  });

  describe('When they are listed', () => {
    it('Then the report has the ones on their way and the ones that arrived today, there', async () => {
      expect.assertions(2);
      const list = vi.spyOn(parcelRepository, 'list').mockResolvedValue([sampleParcel()]);

      await expect(service.list(at(9))).resolves.toEqual([sampleParcel()]);

      vi.mocked(placeService.timeZone).mockResolvedValue('Asia/Tokyo');
      await service.list(at(9));

      expect(list.mock.calls).toEqual([[at(0)], [new Date('2027-01-03T15:00:00Z')]]);
    });

    it('Then the assistant has the ones of the last two months too', async () => {
      expect.assertions(2);
      const list = vi.spyOn(parcelRepository, 'list').mockResolvedValue([sampleParcel()]);

      await expect(service.listAll(at(9))).resolves.toEqual([sampleParcel()]);
      expect(list).toHaveBeenCalledExactlyOnceWith(at(9 - 60 * 24));
    });
  });

  describe('When one is written', () => {
    it('Then its texts lose the spaces around, and its code all of them', async () => {
      expect.assertions(3);
      keep(null);
      const draft = {
        ...BOOTS_NEWS,
        title: ' Scarponi ',
        where: ' Edicola ',
        courier: ' Corriere Lento ',
        code: ' boots 1 ',
        note: ' Al portone ',
      };

      const { id, ...saved } = await service.save(draft, at(9));

      expect(id).toBe(7);
      expect(saved).toEqual({
        ...BOOTS,
        ...BOOTS_NEWS,
        where: 'Edicola',
        courier: 'Corriere Lento',
        note: 'Al portone',
      });
      expect(vi.mocked(parcelRepository.save).mock.calls[0]?.[0]).toMatchObject({ title: 'Scarponi', code: 'BOOTS1' });
    });

    it('Then what is left out stays as it is, and null takes it out', async () => {
      expect.assertions(1);
      keep(sampleParcel({ where: 'Edicola', courier: 'Corriere Lento', code: 'BOOTS1', note: 'Al portone' }));

      await expect(
        service.save({ title: 'Scarponi', step: 'sent', where: null, courier: null, note: null }, at(9)),
      ).resolves.toEqual(sampleParcel({ code: 'BOOTS1' }));
    });

    it('Then the ones that arrived long ago are forgotten first', async () => {
      expect.assertions(1);
      keep(null);

      await service.save(BOOTS_NEWS, at(9));

      expect(parcelRepository.forget).toHaveBeenCalledExactlyOnceWith(at(9 - 60 * 24));
    });

    it('Then one that breaks a rule is refused, and nothing is written', async () => {
      expect.assertions(3);
      keep(null);

      // Half past midnight in Rome: yesterday has gone by there, and not yet in Greenwich.
      await expect(service.save({ ...BOOTS_NEWS, day: '2027-01-03' }, at(0.5))).rejects.toBeInstanceOf(BadRequestError);
      await expect(service.save({ ...BOOTS_NEWS, title: ' ' }, at(9))).rejects.toThrow('title is blank');
      expect(parcelRepository.save).not.toHaveBeenCalled();
    });

    it('Then the hours are checked with what was known of it', async () => {
      expect.assertions(3);
      const draft = { title: 'Scarponi', step: 'sent' as const, to: '09:00' };

      keep(sampleParcel());

      await expect(service.save(draft, at(9))).rejects.toThrow('day is missing');

      keep(sampleParcel({ day: '2027-01-04', from: '10:00' }));

      await expect(service.save(draft, at(9))).rejects.toBeInstanceOf(BadRequestError);
      await expect(service.save(draft, at(9))).rejects.toThrow('to is 09:00');
    });

    it('Then one that nobody wrote cannot have arrived, nor have an id', async () => {
      expect.assertions(4);
      keep(null);

      await expect(service.save({ title: 'Scarponi', step: 'arrived' })).rejects.toBeInstanceOf(NotFoundError);
      await expect(service.save({ title: 'Scarponi', step: 'arrived' })).rejects.toThrow('no such parcel on its way');
      await expect(service.save({ id: 9, title: 'Scarponi', step: 'arrived' })).rejects.toBeInstanceOf(NotFoundError);
      await expect(service.save({ id: 9, title: 'Scarponi', step: 'sent' })).rejects.toThrow('no parcel with the id 9');
    });
  });

  describe('When one arrives', () => {
    it('Then it has arrived now, and one that has not has no when', async () => {
      expect.assertions(2);
      const set = vi.spyOn(parcelRepository, 'setArrived').mockResolvedValue(sampleParcel());

      await expect(service.setArrived(1, true, at(9))).resolves.toEqual(sampleParcel());
      await service.setArrived(1, false);

      expect(set.mock.calls).toEqual([
        [1, at(9)],
        [1, null],
      ]);
    });

    it('Then one that is not there is said to be missing', async () => {
      expect.assertions(1);
      vi.spyOn(parcelRepository, 'setArrived').mockResolvedValue(null);

      await expect(service.setArrived(9, true)).rejects.toThrow('There is no parcel with the id 9');
    });
  });

  it('Then the moment it is now is read from the clock, when nobody says another', async () => {
    expect.assertions(2);
    vi.useFakeTimers({ now: at(9) });
    keep(sampleParcel());
    const list = vi.spyOn(parcelRepository, 'list').mockResolvedValue([]);

    await expect(service.save({ title: 'Scarponi', step: 'arrived' })).resolves.toMatchObject({ arrivedAt: at(9) });
    await service.list();
    await service.listAll();
    vi.useRealTimers();

    expect(list.mock.calls).toEqual([[at(0)], [at(9 - 60 * 24)]]);
  });
});
