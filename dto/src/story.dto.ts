import { IsISO8601, IsOptional, IsString, IsUrl } from 'class-validator';

/** A story to read. */
export class StoryDto {
  /** The same one for the same story, whatever day it is read. */
  @IsString()
  id!: string;

  /** What its site is about, as the person calls it: `Cinema`. */
  @IsString()
  topic!: string;

  /** The site it comes from: `cinema.example`. */
  @IsString()
  site!: string;

  @IsString()
  title!: string;

  /** Where to read it whole. */
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  link!: string;

  /** When it came out: of a topic that says little, a story can be of some days before. */
  @IsISO8601()
  publishedAt!: string;

  /** What it says, in a few lines; none when neither the site nor the assistant has said. */
  @IsOptional()
  @IsString()
  summary?: string;

  /** Why the person has it, after `Perché la vedi`; only when the assistant has chosen it. */
  @IsOptional()
  @IsString()
  why?: string;
}
