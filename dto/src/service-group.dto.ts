import { Type } from 'class-transformer';
import { IsString, ValidateNested } from 'class-validator';
import { WatchedServiceDto } from './watched-service.dto.ts';

/** Some of the services at home, which go together: a window of the house drawn on its page. */
export class ServiceGroupDto {
  @IsString()
  name!: string;

  @ValidateNested({ each: true })
  @Type(() => WatchedServiceDto)
  services!: WatchedServiceDto[];
}
