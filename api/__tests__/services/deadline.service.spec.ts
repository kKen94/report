import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestError, NotFoundError } from '@models';
import { deadlineRepository } from '@repositories';
import { DeadlineService, placeService } from '@services';
import { TOWN } from '../mocks/place.mock.ts';
import { sampleDeadline } from '../support/sample-report.ts';
import { at } from '../support/sample-weather.ts';

// The repository and the place are replaced here, at the service's edge.
describe('Given the deadline service', () => {
  const service = new DeadlineService();
  const saved = sampleDeadline();

  beforeEach(() => {
    vi.spyOn(placeService, 'list').mockResolvedValue({ current: TOWN, recent: [] });
  });

  describe('When they are listed', () => {
    it('Then the ones done today are among them: today there, where the person is', async () => {
      expect.assertions(2);
      const list = vi.spyOn(deadlineRepository, 'list').mockResolvedValue([saved]);

      await expect(service.list(at(9))).resolves.toEqual([saved]);

      vi.mocked(placeService.list).mockResolvedValue({ current: { ...TOWN, timeZone: 'Asia/Tokyo' }, recent: [] });
      await service.list(at(9));

      expect(list.mock.calls).toEqual([[at(0)], [new Date('2027-01-03T15:00:00Z')]]);
    });

    it('Then before any place is chosen, today is the one in Rome', async () => {
      expect.assertions(1);
      vi.mocked(placeService.list).mockResolvedValue({ current: null, recent: [] });
      const list = vi.spyOn(deadlineRepository, 'list').mockResolvedValue([]);

      await service.list(at(0.5));

      expect(list).toHaveBeenCalledExactlyOnceWith(at(0));
    });
  });

  describe('When one is added', () => {
    it.each([
      [null, null],
      [' Alle poste ', 'Alle poste'],
    ])('Then it is written without the spaces around: note %j', async (note, written) => {
      expect.assertions(2);
      const add = vi.spyOn(deadlineRepository, 'add').mockResolvedValue(saved);

      await expect(service.add({ title: ' Pagare il bollo ', day: '2027-01-04', note }, at(9))).resolves.toBe(saved);
      expect(add).toHaveBeenCalledExactlyOnceWith({ title: 'Pagare il bollo', day: '2027-01-04', note: written });
    });

    it('Then one of a day gone by there is refused, and not written', async () => {
      expect.assertions(3);
      const add = vi.spyOn(deadlineRepository, 'add');
      const yesterday = { title: 'Pagare il bollo', day: '2027-01-03', note: null };

      await expect(service.add(yesterday, at(0.5))).rejects.toBeInstanceOf(BadRequestError);
      await expect(service.add({ ...yesterday, title: '  ' }, at(0.5))).rejects.toThrow('title is blank');
      expect(add).not.toHaveBeenCalled();
    });
  });

  describe('When one is changed', () => {
    it('Then only what is given is written, and a null note takes the note out', async () => {
      expect.assertions(1);
      const change = vi.spyOn(deadlineRepository, 'change').mockResolvedValue(saved);

      await service.change(1, { title: ' Bollo ' }, at(9));
      await service.change(1, { note: null }, at(9));
      await service.change(1, { note: ' Alle poste ', day: '2027-01-05' }, at(9));

      expect(change.mock.calls).toEqual([
        [1, { title: 'Bollo', day: undefined, note: undefined }],
        [1, { title: undefined, day: undefined, note: null }],
        [1, { title: undefined, day: '2027-01-05', note: 'Alle poste' }],
      ]);
    });

    it('Then a wrong change is refused, and nothing is written', async () => {
      expect.assertions(2);
      const change = vi.spyOn(deadlineRepository, 'change');

      await expect(service.change(1, { day: '2027-02-30' })).rejects.toThrow('day is "2027-02-30"');
      expect(change).not.toHaveBeenCalled();
    });

    it('Then one that is done is done now, and one that is not has no when', async () => {
      expect.assertions(2);
      const change = vi.spyOn(deadlineRepository, 'change').mockResolvedValue(saved);

      await expect(service.setDone(1, true, at(9))).resolves.toBe(saved);
      await service.setDone(1, false);

      expect(change.mock.calls).toEqual([
        [1, { doneAt: at(9) }],
        [1, { doneAt: null }],
      ]);
    });
  });

  describe('When one is taken out', () => {
    it('Then it is the one that was there', async () => {
      expect.assertions(1);
      vi.spyOn(deadlineRepository, 'remove').mockResolvedValue(saved);

      await expect(service.remove(1)).resolves.toBe(saved);
    });
  });

  describe('When there is none with the id', () => {
    it('Then every change says so', async () => {
      expect.assertions(4);
      vi.spyOn(deadlineRepository, 'change').mockResolvedValue(null);
      vi.spyOn(deadlineRepository, 'remove').mockResolvedValue(null);

      await expect(service.change(9, {})).rejects.toBeInstanceOf(NotFoundError);
      await expect(service.setDone(9, true)).rejects.toThrow('There is no deadline with the id 9');
      await expect(service.remove(9)).rejects.toBeInstanceOf(NotFoundError);
      await expect(service.remove(9)).rejects.toThrow('There is no deadline with the id 9');
    });
  });

  it('Then the day it is now is read from the clock, when nobody says another', async () => {
    expect.assertions(1);
    vi.useFakeTimers({ now: at(9) });
    vi.spyOn(deadlineRepository, 'add').mockResolvedValue(saved);

    await expect(service.add({ title: 'Bollo', day: '2027-01-04', note: null })).resolves.toBe(saved);
    vi.useRealTimers();
  });
});
