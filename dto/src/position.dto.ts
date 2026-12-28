import { IsNumber, Max, Min } from 'class-validator';

/** The point of the map the person is at, as their device says it. */
export class PositionDto {
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude!: number;

  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude!: number;
}
