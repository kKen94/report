import { Type } from 'class-transformer';
import { IsISO8601, IsOptional, ValidateNested } from 'class-validator';
import { StoryDto } from './story.dto.ts';

/** The news of the day: a few stories, so they can be finished. */
export class NewsDto {
  /** When the sites gave what they had; none until one answers, also on the morning after a day without stories. */
  @IsOptional()
  @IsISO8601()
  gatheredAt?: string;

  /** The stories chosen, in the order to read them. */
  @ValidateNested({ each: true })
  @Type(() => StoryDto)
  stories!: StoryDto[];
}
