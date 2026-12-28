import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { deps, initDeps } from '@deps';
import { logger } from '@helpers';
import { uptimeKumaIntegration } from '@integrations';
import { type Deps, type ServiceGroup, ServiceUnavailableError, type WatchedService } from '@models';
import { HouseService } from '@services';
import { HOUSE, STATUS_PAGE } from '../mocks/house.mock.ts';
import { at } from '../support/sample-weather.ts';

// Uptime Kuma is replaced here, at the service's edge.
describe('Given the services at home', () => {
  let bound: Deps;

  /** Connects a status page, or none. */
  const connect = (statusPageUrl: string | undefined): void => {
    initDeps({ ...bound, environment: { ...bound.environment, statusPageUrl } });
  };

  /** What the page says of its only service. */
  const only = (state: WatchedService['state'], since: Date | null = null): ServiceGroup[] => [
    { name: 'Foto', services: [{ name: 'Album', state, since }] },
  ];

  beforeEach(() => {
    bound = deps();
    connect(STATUS_PAGE);
  });

  afterEach(() => {
    initDeps(bound);
  });

  it('Then without a status page there is nothing to say, and nobody is asked', async () => {
    expect.assertions(2);
    connect(undefined);
    const groups = vi.spyOn(uptimeKumaIntegration, 'groups').mockResolvedValue([]);
    const house = new HouseService();

    await house.refresh(at(7));

    expect(house.read()).toBeNull();
    expect(groups).not.toHaveBeenCalled();
  });

  it('Then before the page answers its services are not known', () => {
    expect.assertions(1);

    expect(new HouseService().read()).toEqual({ address: STATUS_PAGE, readAt: null, groups: [] });
  });

  it('Then what the page says is there, with when it said it', async () => {
    expect.assertions(2);
    const groups = vi.spyOn(uptimeKumaIntegration, 'groups').mockResolvedValue(HOUSE.groups);
    const house = new HouseService();

    await house.refresh(at(7));

    expect(house.read()).toEqual({ address: STATUS_PAGE, readAt: at(7), groups: HOUSE.groups });
    expect(groups).toHaveBeenCalledExactlyOnceWith(STATUS_PAGE, at(7));
  });

  it('Then one that does not answer leaves what it said, and the log says it once', async () => {
    expect.assertions(3);
    const groups = vi.spyOn(uptimeKumaIntegration, 'groups').mockResolvedValue(HOUSE.groups);
    const warn = vi.spyOn(logger, 'warn');
    const house = new HouseService();
    await house.refresh(at(7));
    groups.mockRejectedValue(new ServiceUnavailableError('Uptime Kuma does not answer (ECONNREFUSED)'));

    await house.refresh(at(7.1));
    await house.refresh(at(7.2));

    expect(house.read()).toMatchObject({ readAt: at(7), groups: HOUSE.groups });
    expect(warn.mock.calls).toEqual([
      ['The services at home were not read', { reason: 'Uptime Kuma does not answer (ECONNREFUSED)' }],
    ]);

    groups.mockResolvedValueOnce(HOUSE.groups);
    await house.refresh(at(7.3));
    await house.refresh(at(7.4));

    // It had answered in between: that it does not any more is news.
    expect(warn).toHaveBeenCalledTimes(2);
  });

  it('Then when the page no longer says since when one is down, what it said before stays', async () => {
    expect.assertions(3);
    const groups = vi.spyOn(uptimeKumaIntegration, 'groups').mockResolvedValue(only('down', at(5)));
    const house = new HouseService();
    const refresh = async (hour: number): Promise<ServiceGroup[] | undefined> => {
      await house.refresh(at(hour));
      return house.read()?.groups;
    };
    await refresh(6);
    groups.mockResolvedValue(only('down'));

    await expect(refresh(8)).resolves.toEqual(only('down', at(5)));

    groups.mockResolvedValue(only('up'));

    await expect(refresh(9)).resolves.toEqual(only('up'));

    // It has stopped again, and nobody has seen when.
    groups.mockResolvedValue(only('down'));

    await expect(refresh(12)).resolves.toEqual(only('down'));
  });
});
