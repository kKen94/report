import { IsISO8601, IsString } from 'class-validator';

/** The sentence of a part of the day: what the sky is about to do, and what to do about it. */
export class HeadlineDto {
  /** When it starts to be true; it is until the next one does. */
  @IsISO8601()
  from!: string;

  /** What happens: `Piove fino alle 17.` */
  @IsString()
  lead!: string;

  /** What to do, or what comes next: `Prendi l’ombrello.` */
  @IsString()
  rest!: string;
}
