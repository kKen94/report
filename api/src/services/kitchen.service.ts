import { deps } from '@deps';
import { dayAt, logger } from '@helpers';
import { menuIntegration } from '@integrations';
import type { Kitchen } from '@models';

/**
 * What there is to eat and to buy, as menu says. menu keeps it, so here it stays in memory and is never saved: when the
 * api starts again, it asks again.
 */
export class KitchenService {
  private said: Omit<Kitchen, 'address'> = { readAt: null, days: [], shopping: [] };
  /** Whether it answered the last time, so the log says once that it does not. */
  private answers = true;

  /**
   * @returns what menu said when it last answered; `null` when it is not connected.
   */
  read(): Kitchen | null {
    const { menu } = deps().environment;
    return menu === undefined ? null : { address: menu.pages, ...this.said };
  }

  /**
   * Asks menu for the seven days from today, and for the shopping list. When it does not answer to both, what it said
   * the last time stays.
   *
   * @param timeZone - the time zone of the place, which says what day it is.
   * @param now - the moment of the request.
   */
  async refresh(timeZone: string, now = new Date()): Promise<void> {
    const { menu } = deps().environment;
    if (menu === undefined) return;
    try {
      const [days, shopping] = await Promise.all([
        menuIntegration.days(menu.address, dayAt(now, timeZone)),
        menuIntegration.shopping(menu.address),
      ]);
      this.said = { readAt: now, days, shopping };
      this.answers = true;
    } catch (error: unknown) {
      if (this.answers) logger.warn('menu was not read', { reason: (error as Error).message });
      this.answers = false;
    }
  }
}

/** The instance the other services use. */
export const kitchenService = new KitchenService();
