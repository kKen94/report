import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { deps, initDeps } from '@deps';
import { logger } from '@helpers';
import { menuIntegration } from '@integrations';
import { type Deps, type MenuSettings, ServiceUnavailableError } from '@models';
import { KitchenService } from '@services';
import { KITCHEN, MENU } from '../mocks/kitchen.mock.ts';
import { at } from '../support/sample-weather.ts';

// menu is replaced here, at the service's edge.
describe('Given what there is to eat and to buy', () => {
  let bound: Deps;

  /** Connects menu, or none. */
  const connect = (menu: MenuSettings | undefined): void => {
    initDeps({ ...bound, environment: { ...bound.environment, menu } });
  };

  beforeEach(() => {
    bound = deps();
    connect(MENU);
    vi.spyOn(menuIntegration, 'days').mockResolvedValue(KITCHEN.days);
    vi.spyOn(menuIntegration, 'shopping').mockResolvedValue(KITCHEN.shopping);
  });

  afterEach(() => {
    initDeps(bound);
  });

  it('Then without menu there is nothing to say, and nobody is asked', async () => {
    expect.assertions(4);
    connect(undefined);
    const warn = vi.spyOn(logger, 'warn');
    const kitchen = new KitchenService();

    await kitchen.refresh('Europe/Rome', at(7));

    expect(kitchen.read()).toBeNull();
    expect(menuIntegration.days).not.toHaveBeenCalled();
    expect(menuIntegration.shopping).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  it('Then before menu answers nobody knows', () => {
    expect.assertions(1);

    expect(new KitchenService().read()).toEqual({
      address: MENU.pages,
      readAt: null,
      from: null,
      days: [],
      shopping: [],
    });
  });

  it('Then what menu says is there, with when, of which days, and where a phone opens it', async () => {
    expect.assertions(3);
    const kitchen = new KitchenService();

    // Eleven in the evening in Rome, the morning of the day after in Tokyo.
    await kitchen.refresh('Asia/Tokyo', at(23));

    expect(kitchen.read()).toEqual({ ...KITCHEN, readAt: at(23), from: '2027-01-05' });
    expect(menuIntegration.days).toHaveBeenCalledExactlyOnceWith(MENU.address, '2027-01-05');
    expect(menuIntegration.shopping).toHaveBeenCalledExactlyOnceWith(MENU.address);
  });

  it('Then when it does not answer what it said stays, and the log says it once', async () => {
    expect.assertions(3);
    const warn = vi.spyOn(logger, 'warn');
    const kitchen = new KitchenService();
    await kitchen.refresh('Europe/Rome', at(7));
    // The plan arrives and the list does not: the two always are of the same moment.
    vi.mocked(menuIntegration.days).mockResolvedValue([]);
    vi.mocked(menuIntegration.shopping).mockRejectedValue(
      new ServiceUnavailableError('menu does not answer (ECONNREFUSED)'),
    );

    await kitchen.refresh('Europe/Rome', at(7.1));
    await kitchen.refresh('Europe/Rome', at(7.2));

    expect(kitchen.read()).toEqual({ ...KITCHEN, readAt: at(7) });
    expect(warn.mock.calls).toEqual([['menu was not read', { reason: 'menu does not answer (ECONNREFUSED)' }]]);

    vi.mocked(menuIntegration.shopping).mockResolvedValueOnce(KITCHEN.shopping);
    await kitchen.refresh('Europe/Rome', at(7.3));
    await kitchen.refresh('Europe/Rome', at(7.4));

    // It had answered in between: that it does not any more is news.
    expect(warn).toHaveBeenCalledTimes(2);
  });
});
