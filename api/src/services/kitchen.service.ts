import { deps } from '@deps';
import { dayAt, warnOnce } from '@helpers';
import { menuIntegration } from '@integrations';
import type { Kitchen } from '@models';

/**
 * What there is to eat and to buy, as menu says. menu keeps it, so here it stays in memory and is never saved: when the
 * api starts again, it asks again.
 */
export class KitchenService {
  private said: Omit<Kitchen, 'address'> = { readAt: null, from: null, days: [], shopping: [] };
  /** Why it does not answer, as far as the log has said; empty while it does. */
  private readonly told = new Set<string>();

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
    const from = dayAt(now, timeZone);
    try {
      const [days, shopping] = await Promise.all([
        menuIntegration.days(menu.address, from),
        menuIntegration.shopping(menu.address),
      ]);
      this.said = { readAt: now, from, days, shopping };
      this.told.clear();
    } catch (error: unknown) {
      warnOnce(this.told, 'menu was not read', error);
    }
  }
}

/** The instance the other services use. */
export const kitchenService = new KitchenService();
