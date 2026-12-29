import { IsString } from 'class-validator';

/** Which stories the person has saved, as they are after a change. */
export class SavedStoriesDto {
  /** Their ids, the last one saved first: `GET /api/stories/saved` has the stories. */
  @IsString({ each: true })
  savedStories!: string[];
}
