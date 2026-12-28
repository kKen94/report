import { HouseDto, ServiceGroupDto, WatchedServiceDto } from 'dto';
import type { House } from '@models';

/**
 * @param house - the services at home, from HouseService.
 * @returns the dto the client reads, without the moments nobody knows.
 */
export function toHouseDto({ address, readAt, groups }: House): HouseDto {
  return Object.assign(new HouseDto(), {
    address,
    readAt: readAt?.toISOString(),
    groups: groups.map(({ name, services }) =>
      Object.assign(new ServiceGroupDto(), {
        name,
        services: services.map(({ name: service, state, since }) =>
          Object.assign(new WatchedServiceDto(), {
            name: service,
            state,
            since: since?.toISOString(),
          } satisfies WatchedServiceDto),
        ),
      } satisfies ServiceGroupDto),
    ),
  } satisfies HouseDto);
}
