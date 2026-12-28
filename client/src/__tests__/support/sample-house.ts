import type { HouseAnswer } from '@models';
import { HOUSE } from '../mocks/house.mock';

/** A service of the samples: its name, how it is, and when it stopped. */
type SampleService = readonly [string, HouseAnswer['groups'][number]['services'][number]['state'], string?];

/**
 * Makes the services at home, as the status page says them two minutes before ten.
 *
 * @param groups - the groups, by name, each with its services.
 * @returns the services, as the api writes them.
 */
export function houseWith(groups: Record<string, readonly SampleService[]>): HouseAnswer {
  return {
    ...HOUSE,
    groups: Object.entries(groups).map(([name, services]) => ({
      name,
      services: services.map(([service, state, since]) => ({ name: service, state, ...(since && { since }) })),
    })),
  };
}
