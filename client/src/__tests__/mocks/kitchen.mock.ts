import type { KitchenAnswer, ShoppingItem } from '@models';

/** What there is to eat and to buy on the Monday of the samples, as menu said two minutes before ten. */
export const KITCHEN: KitchenAnswer = {
  address: 'https://menu.test',
  readAt: '2026-12-28T08:58:00.000Z',
  from: '2026-12-28',
  days: [
    {
      day: '2026-12-28',
      lunch: { servings: 1, dishes: [{ id: 'insalata-di-farro', title: 'Insalata di farro', minutes: 25 }] },
      dinner: {
        servings: 2,
        dishes: [
          { id: 'gnocchi-al-pesto', title: 'Gnocchi al pesto', minutes: 40 },
          { id: 'spinaci-al-limone', title: 'Spinaci al limone', minutes: 10 },
        ],
      },
    },
    {
      day: '2026-12-29',
      dinner: { servings: 4, dishes: [{ id: 'zuppa-di-ceci', title: 'Zuppa di ceci', minutes: 55 }] },
    },
    {
      day: '2026-12-31',
      lunch: { servings: 2, dishes: [{ id: 'pasta-e-fagioli', title: 'Pasta e fagioli', minutes: 35 }] },
      dinner: {
        servings: 6,
        dishes: [
          { id: 'orata-al-forno', title: 'Orata al forno', minutes: 45 },
          { id: 'patate-arrosto', title: 'Patate arrosto', minutes: 60 },
        ],
      },
    },
  ],
  shopping: [
    {
      name: 'Orata',
      namePlural: 'Orate',
      pieces: 6,
      aisle: 'meat_and_fish',
      status: 'to_buy',
      recipeId: 'orata-al-forno',
    },
    { name: 'Patata', namePlural: 'Patate', aisle: 'produce', status: 'to_buy', recipeId: 'gnocchi-al-pesto' },
    {
      name: 'Limone',
      namePlural: 'Limoni',
      pieces: 1,
      aisle: 'produce',
      status: 'to_buy',
      recipeId: 'spinaci-al-limone',
    },
    { name: 'patata', namePlural: 'patate', aisle: 'produce', status: 'to_buy', recipeId: 'patate-arrosto' },
    { name: 'Farina', aisle: 'at_home', status: 'to_check', recipeId: 'gnocchi-al-pesto' },
    { name: 'Olio', aisle: 'at_home', status: 'to_buy' },
    { name: 'Caffè', aisle: 'shelf', status: 'to_buy' },
  ],
};

/** Something to buy that is counted, as menu writes it when nobody has said how many. */
export const EGG: ShoppingItem = { name: 'Uovo', namePlural: 'Uova', aisle: 'dairy_and_eggs', status: 'to_buy' };
