import { type Mock, beforeEach, describe, expect, it, vi } from 'vitest';
import { MenuIntegration } from '@integrations';
import { ServiceUnavailableError } from '@models';
import { KITCHEN, MENU, PLAN_ANSWER, SHOPPING_ANSWER } from '../mocks/kitchen.mock.ts';

describe('Given menu, the app of the recipes', () => {
  let asked: Mock<typeof fetch>;

  /** Makes it answer with a text, or with the JSON of anything else. */
  const answer = (body: unknown, status = 200): void => {
    asked.mockResolvedValue(new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }));
  };

  beforeEach(() => {
    asked = vi.spyOn(globalThis, 'fetch');
  });

  it('Then of its plan there are the days with something in them', async () => {
    expect.assertions(3);
    answer(PLAN_ANSWER);

    await expect(new MenuIntegration().days(MENU.address, '2027-01-04')).resolves.toEqual(KITCHEN.days);
    expect(String(asked.mock.calls[0]?.[0] as URL)).toBe('http://menu.test:8080/api/plan?from=2027-01-04');
    expect(asked.mock.calls[0]?.[1]?.headers).toMatchObject({ Accept: 'application/json' });
  });

  it('Then a meal without a dish is one with nothing planned', async () => {
    expect.assertions(1);
    const [monday] = PLAN_ANSWER.days;
    answer({
      days: [
        { ...monday, lunch: { servings: 2, dishes: [] } },
        { day: '2027-01-05', lunch: { servings: 2, dishes: [] } },
      ],
    });

    await expect(new MenuIntegration().days(MENU.address, '2027-01-04')).resolves.toEqual(KITCHEN.days.slice(0, 1));
  });

  it('Then of its shopping list there is what nobody has taken yet, and how many of what is counted', async () => {
    expect.assertions(2);
    answer(SHOPPING_ANSWER);

    await expect(new MenuIntegration().shopping(MENU.address)).resolves.toEqual(KITCHEN.shopping);
    expect(String(asked.mock.calls[0]?.[0] as URL)).toBe('http://menu.test:8080/api/shopping');
  });

  it('Then an aisle or a status nobody knows does not hide the rest of the list', async () => {
    expect.assertions(1);
    const coffee = SHOPPING_ANSWER.items.at(-1);
    answer({
      items: [
        { ...coffee, name: 'Pane', aisle: 'bakery' },
        { ...coffee, name: 'Latte', status: 'ordered' },
      ],
    });

    await expect(new MenuIntegration().shopping(MENU.address)).resolves.toEqual([
      { ...KITCHEN.shopping.at(-1), name: 'Pane', aisle: 'shelf' },
    ]);
  });

  it.each([
    ['the page of a login', '<html>Login</html>'],
    ['another shape', { ok: true }],
    ['a day that is not one', { days: [{ day: 'lunedì' }] }],
  ])('Then %s is not taken for its plan', async (_case, body) => {
    expect.assertions(2);
    answer(body);

    const failure = new MenuIntegration().days(MENU.address, '2027-01-04');

    await expect(failure).rejects.toBeInstanceOf(ServiceUnavailableError);
    await expect(failure).rejects.toThrow('menu answered something else than what was asked');
  });

  it('Then an error is told by its status', async () => {
    expect.assertions(1);
    answer('Bad gateway', 502);

    await expect(new MenuIntegration().shopping(MENU.address)).rejects.toThrow(
      'menu answered with an error (status 502)',
    );
  });
});
