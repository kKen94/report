import { Type } from 'class-transformer';
import { IsISO8601, IsOptional, IsString, ValidateNested } from 'class-validator';
import { ServiceGroupDto } from './service-group.dto.ts';

/** How the services at home are, as the status page that watches them says. */
export class HouseDto {
  /** The status page, as a browser opens it. */
  @IsString()
  address!: string;

  /** When it last answered: the services are as they were then. None until it has. */
  @IsOptional()
  @IsISO8601()
  readAt?: string;

  @ValidateNested({ each: true })
  @Type(() => ServiceGroupDto)
  groups!: ServiceGroupDto[];
}
