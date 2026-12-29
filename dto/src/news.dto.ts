import { Type } from 'class-transformer';
import { IsISO8601, IsOptional, Matches, ValidateNested } from 'class-validator';
import { StoryDto } from './story.dto.ts';

/** The news of the day: a few stories, so they can be finished. */
export class NewsDto {
  /** The day they are of, as `YYYY-MM-DD`: until the sites are asked, in the morning, the one before. */
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  day?: string;

  /** When the sites gave what they had; none until one answers, also on the morning after a day without stories. */
  @IsOptional()
  @IsISO8601()
  gatheredAt?: string;

  /** The stories chosen, in the order to read them. */
  @ValidateNested({ each: true })
  @Type(() => StoryDto)
  stories!: StoryDto[];

  /** The days before it whose stories can still be read, the last one first: `GET /api/news/:day` has them. */
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { each: true })
  earlier!: string[];
}
