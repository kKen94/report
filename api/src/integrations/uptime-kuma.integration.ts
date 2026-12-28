import { CONSTANTS } from '@constants';
import { askOutside } from '@helpers';
import { type ServiceGroup, ServiceUnavailableError, type WatchedService } from '@models';
import { beatsAnswerSchema, statusPageAnswerSchema } from '@schemas';

/** Uptime Kuma, which watches the services at home: the api reads one of its status pages, which asks for no key. */
export class UptimeKumaIntegration {
  /**
   * Reads a status page.
   *
   * @param address - its address, as a browser opens it.
   * @returns its groups, with how each service is; one that watches nothing yet is left out.
   * @throws ServiceUnavailableError when it does not answer, there is no such page, or it answers something else.
   */
  async groups(address: string): Promise<ServiceGroup[]> {
    const path = new URL(address).pathname.replace(/\/$/, '');
    const [page, beats] = await Promise.all([
      this.ask(new URL(path.replace('/status/', '/api/status-page/'), address), statusPageAnswerSchema),
      this.ask(new URL(path.replace('/status/', '/api/status-page/heartbeat/'), address), beatsAnswerSchema),
    ]);
    return page.publicGroupList
      .filter(({ monitorList }) => monitorList.length > 0)
      .map(({ name, monitorList }) => ({
        name,
        services: monitorList.map(monitor => ({
          name: monitor.name,
          ...this.stateOf(beats.heartbeatList[String(monitor.id)] ?? []),
        })),
      }));
  }

  /**
   * @param beats - the last beats of a service, from the oldest.
   * @returns how it is; one that has none yet, or a status nobody knows, is not said to be down.
   */
  private stateOf(beats: readonly { status: number; time: Date }[]): Omit<WatchedService, 'name'> {
    const states = beats.map(({ status }) => CONSTANTS.HOUSE.BEATS[status]);
    const before = states.findLastIndex(state => state !== 'down');
    // Down in all the beats it gives: it stopped before the first of them, and nobody says when.
    const firstDown = before === -1 ? undefined : beats[before + 1];
    return { state: states.at(-1) ?? 'up', since: firstDown?.time ?? null };
  }

  /**
   * @param url - what to ask for.
   * @param schema - the shape the answer must have.
   * @returns what it says.
   * @throws ServiceUnavailableError when it does not answer, or answers something else.
   */
  private async ask<Shape>(url: URL, schema: { parse(answer: unknown): Shape }): Promise<Shape> {
    const text = await askOutside({ url, name: 'Uptime Kuma', accept: 'application/json' });
    try {
      return schema.parse(JSON.parse(text));
    } catch (error: unknown) {
      throw new ServiceUnavailableError('Uptime Kuma answered something else than what was asked', { cause: error });
    }
  }
}

/** The instance the services use. */
export const uptimeKumaIntegration = new UptimeKumaIntegration();
