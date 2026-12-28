import { CONSTANTS } from '@constants';
import { askOutside } from '@helpers';
import { type MealDay, ServiceUnavailableError, type ShoppingItem } from '@models';
import { planAnswerSchema, shoppingAnswerSchema } from '@schemas';

/** menu, the app of the recipes: the api reads its weekly plan and its shopping list, and never writes there. */
export class MenuIntegration {
  /**
   * @param address - where menu is.
   * @param from - the first of the seven days, as `YYYY-MM-DD`.
   * @returns the ones with something planned, in order.
   * @throws ServiceUnavailableError when it does not answer, or answers something else.
   */
  async days(address: string, from: string): Promise<MealDay[]> {
    const { days } = await this.ask(new URL(`/api/plan?from=${from}`, address), planAnswerSchema);
    return days
      .filter(({ lunch, dinner }) => lunch !== undefined || dinner !== undefined)
      .map(({ day, lunch = null, dinner = null }) => ({ day, lunch, dinner }));
  }

  /**
   * @param address - where menu is.
   * @returns what is left of the shopping list: what is taken is not in it.
   * @throws ServiceUnavailableError when it does not answer, or answers something else.
   */
  async shopping(address: string): Promise<ShoppingItem[]> {
    const { STATUSES, MEASURES } = CONSTANTS.KITCHEN;
    const { items } = await this.ask(new URL('/api/shopping', address), shoppingAnswerSchema);
    return items.flatMap(
      ({ name, namePlural = null, quantity, quantityMax = quantity, unit, aisle, status, recipe }) => {
        const known = STATUSES.find(each => each === status);
        if (known === undefined) return [];
        const pieces = MEASURES.some(measure => measure === unit) ? null : (quantityMax ?? null);
        return [{ name, namePlural, pieces, aisle, status: known, recipeId: recipe?.id ?? null }];
      },
    );
  }

  /**
   * @param url - what to ask for.
   * @param schema - the shape the answer must have.
   * @returns what it says.
   * @throws ServiceUnavailableError when it does not answer, or answers something else.
   */
  private async ask<Shape>(url: URL, schema: { parse(answer: unknown): Shape }): Promise<Shape> {
    const text = await askOutside({ url, name: 'menu', accept: 'application/json' });
    try {
      return schema.parse(JSON.parse(text));
    } catch (error: unknown) {
      throw new ServiceUnavailableError('menu answered something else than what was asked', { cause: error });
    }
  }
}

/** The instance the services use. */
export const menuIntegration = new MenuIntegration();
