import { CONSTANTS } from '@constants';
import { type ChosenStory, NotFoundError } from '@models';
import { savedStoryRepository } from '@repositories';
import { newsService } from './news.service.ts';

/** The stories the person has saved, to read them later or again. They stay until the person takes them off. */
export class SavedStoryService {
  /**
   * @returns the stories, the last one saved first.
   */
  async list(): Promise<ChosenStory[]> {
    return savedStoryRepository.list();
  }

  /**
   * Saves a story, or takes it off.
   *
   * @param id - the story.
   * @param saved - whether it is saved: saying it twice changes nothing more.
   * @param now - the moment it is said.
   * @throws NotFoundError when it is to be saved, and no day that is kept has it.
   */
  async setSaved(id: string, saved: boolean, now = new Date()): Promise<void> {
    await savedStoryRepository.forget(new Date(now.getTime() - CONSTANTS.NEWS.REMEMBERED_MS));
    const isThere = await savedStoryRepository.setRemoved(id, saved ? null : now);
    if (isThere || !saved) return;
    const story = await newsService.find(id);
    if (story === null) throw new NotFoundError(`There is no story with the id ${id}`);
    await savedStoryRepository.save(story, now);
  }
}

/** The instance the controllers and the other services use. */
export const savedStoryService = new SavedStoryService();
