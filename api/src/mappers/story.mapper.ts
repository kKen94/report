import { SavedStoriesDto, StoryDto, StoryListDto } from 'dto';
import type { ChosenStory } from '@models';

/**
 * @param story - a story to read.
 * @returns the dto the client reads: what nobody has said is left out.
 */
export function toStoryDto({ summary, why, ...story }: ChosenStory): StoryDto {
  return Object.assign(new StoryDto(), { ...story, summary: summary ?? undefined, why: why ?? undefined });
}

/**
 * @param stories - some stories to read.
 * @returns the dto of the routes that give them alone.
 */
export function toStoryListDto(stories: readonly ChosenStory[]): StoryListDto {
  return Object.assign(new StoryListDto(), {
    stories: stories.map(story => toStoryDto(story)),
  } satisfies StoryListDto);
}

/**
 * @param stories - the stories the person has saved.
 * @returns the dto the route that saves one answers with.
 */
export function toSavedStoriesDto(stories: readonly ChosenStory[]): SavedStoriesDto {
  return Object.assign(new SavedStoriesDto(), {
    savedStories: stories.map(({ id }) => id),
  } satisfies SavedStoriesDto);
}
