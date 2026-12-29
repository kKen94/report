import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NotFoundError } from '@models';
import { savedStoryRepository } from '@repositories';
import { SavedStoryService, newsService } from '@services';
import { FILM_TO_READ } from '../mocks/news.mock.ts';
import { at } from '../support/sample-weather.ts';

// The repository and the news are replaced here, at the service's edge.
describe('Given the service of the saved stories', () => {
  const service = new SavedStoryService();
  const { id } = FILM_TO_READ;

  beforeEach(() => {
    vi.spyOn(savedStoryRepository, 'list').mockResolvedValue([FILM_TO_READ]);
    vi.spyOn(savedStoryRepository, 'save').mockResolvedValue();
    vi.spyOn(savedStoryRepository, 'setRemoved').mockResolvedValue(false);
    vi.spyOn(savedStoryRepository, 'forget').mockResolvedValue();
    vi.spyOn(newsService, 'find').mockResolvedValue(FILM_TO_READ);
  });

  it('Then they are listed as they are kept', async () => {
    expect.assertions(1);

    await expect(service.list()).resolves.toEqual([FILM_TO_READ]);
  });

  it('Then one that is not there is saved whole, as the person has it to read', async () => {
    expect.assertions(2);

    await service.setSaved(id, true, at(9));

    expect(newsService.find).toHaveBeenCalledExactlyOnceWith(id);
    expect(savedStoryRepository.save).toHaveBeenCalledExactlyOnceWith(FILM_TO_READ, at(9));
  });

  it('Then one that is there already, or was until a moment ago, is only put back', async () => {
    expect.assertions(3);
    vi.mocked(savedStoryRepository.setRemoved).mockResolvedValue(true);

    await service.setSaved(id, true, at(9));

    expect(savedStoryRepository.setRemoved).toHaveBeenCalledExactlyOnceWith(id, null);
    expect(newsService.find).not.toHaveBeenCalled();
    expect(savedStoryRepository.save).not.toHaveBeenCalled();
  });

  it.each([true, false])('Then one is taken off, whether it is there or not: %s', async isThere => {
    expect.assertions(3);
    vi.mocked(savedStoryRepository.setRemoved).mockResolvedValue(isThere);

    await service.setSaved(id, false, at(9));

    expect(savedStoryRepository.setRemoved).toHaveBeenCalledExactlyOnceWith(id, at(9));
    expect(newsService.find).not.toHaveBeenCalled();
    expect(savedStoryRepository.save).not.toHaveBeenCalled();
  });

  it('Then one that no day has can not be saved', async () => {
    expect.assertions(3);
    vi.mocked(newsService.find).mockResolvedValue(null);

    const saving = service.setSaved('nessuna', true);

    await expect(saving).rejects.toBeInstanceOf(NotFoundError);
    await expect(saving).rejects.toThrow('There is no story with the id nessuna');
    expect(savedStoryRepository.save).not.toHaveBeenCalled();
  });

  it('Then the ones taken off a day ago are forgotten first', async () => {
    expect.assertions(2);

    await service.setSaved(id, true, at(9));

    expect(savedStoryRepository.forget).toHaveBeenCalledExactlyOnceWith(at(9 - 24));
    expect(savedStoryRepository.forget).toHaveBeenCalledBefore(vi.mocked(savedStoryRepository.setRemoved));
  });
});
