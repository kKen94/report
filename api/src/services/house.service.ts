import { deps } from '@deps';
import { logger } from '@helpers';
import { uptimeKumaIntegration } from '@integrations';
import type { House, ServiceGroup } from '@models';

/**
 * The services at home, as a status page of Uptime Kuma shows them. What it says is good for a minute, so it is kept in
 * memory and never saved: when the api starts again, it asks again.
 */
export class HouseService {
  private readAt: Date | null = null;
  private groups: ServiceGroup[] = [];
  /** Whether it answered the last time, so the log says once that it does not. */
  private answers = true;

  /**
   * @returns how the services were when the page last answered; `null` when no page is connected.
   */
  read(): House | null {
    const { statusPageUrl: address } = deps().environment;
    return address === undefined ? null : { address, readAt: this.readAt, groups: this.groups };
  }

  /**
   * Asks the page how the services are. One that does not answer leaves what it said the last time.
   *
   * @param now - the moment of the request.
   */
  async refresh(now = new Date()): Promise<void> {
    const { statusPageUrl: address } = deps().environment;
    if (address === undefined) return;
    try {
      this.groups = this.remembering(await uptimeKumaIntegration.groups(address, now));
      this.readAt = now;
      this.answers = true;
    } catch (error: unknown) {
      if (this.answers) logger.warn('The services at home were not read', { reason: (error as Error).message });
      this.answers = false;
    }
  }

  /**
   * The page gives the last hundred beats of a service: of one that is down for longer it does not say since when any
   * more, but the api has seen it.
   *
   * @param groups - what the page says now.
   * @returns the same, with what it said before about when each stopped.
   */
  private remembering(groups: ServiceGroup[]): ServiceGroup[] {
    return groups.map(group => ({
      ...group,
      services: group.services.map(service => {
        if (service.state !== 'down' || service.since !== null) return service;
        const before = this.groups
          .find(({ name }) => name === group.name)
          ?.services.find(({ name }) => name === service.name);
        return { ...service, since: before?.since ?? null };
      }),
    }));
  }
}

/** The instance the other services use. */
export const houseService = new HouseService();
