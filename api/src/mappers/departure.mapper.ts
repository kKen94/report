import { DepartureDto } from 'dto';
import type { Departure } from '@models';

/**
 * @param departure - when to leave for an appointment, from DepartureService.
 * @returns the dto the client reads.
 */
export function toDepartureDto({ at, minutes }: Departure): DepartureDto {
  return Object.assign(new DepartureDto(), { at: at.toISOString(), minutes } satisfies DepartureDto);
}
