import { IsInt, IsString, Min } from 'class-validator';

/** A dish of a meal: a recipe of menu. */
export class DishDto {
  /** The recipe's name in the addresses of menu, such as `cacio-e-pepe`. */
  @IsString()
  id!: string;

  @IsString()
  title!: string;

  /** How long it takes, in minutes. */
  @IsInt()
  @Min(0)
  minutes!: number;
}
