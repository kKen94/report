/** The services at home, as the status page that watches them says. */
export interface House {
  /** The status page, as a browser opens it. */
  address: string;
  /** When it last answered: the services are as they were then. Nothing until it has. */
  readAt: number | undefined;
  groups: readonly ServiceGroup[];
}

/** Some of the services, which go together: a window of the house. */
export interface ServiceGroup {
  name: string;
  services: readonly WatchedService[];
}

/** Something that is watched. */
interface WatchedService {
  name: string;
  /** Whether it answers, or is being worked on, or nobody looks at it any more. */
  state: 'up' | 'down' | 'maintenance' | 'unwatched';
  /** When it stopped; nothing for one that has not, or when nobody saw it. */
  since: number | undefined;
}
