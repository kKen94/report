import type { CONSTANTS } from '@constants';

/** How the services at home are, as the status page that watches them says. */
export interface House {
  /** The status page, as a browser opens it. */
  address: string;
  /** When it last answered: the services are as they were then. `null` when it has not since the api started. */
  readAt: Date | null;
  /** In the order of the page. */
  groups: ServiceGroup[];
}

/** Some of the services, which go together. */
export interface ServiceGroup {
  name: string;
  services: WatchedService[];
}

/** Something that is watched. */
export interface WatchedService {
  name: string;
  state: (typeof CONSTANTS.HOUSE.STATES)[number];
  /** When it stopped; `null` for one that has not, or when nobody saw it. */
  since: Date | null;
}
