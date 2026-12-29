import { Type } from 'class-transformer';
import { ValidateNested } from 'class-validator';
import { StoryDto } from './story.dto.ts';

/** Some stories: the ones of a day gone by, or the ones the person has saved. */
export class StoryListDto {
  /** The stories, in the order to read them. */
  @ValidateNested({ each: true })
  @Type(() => StoryDto)
  stories!: StoryDto[];
}
