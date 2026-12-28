import type { Kitchen, MenuSettings } from '@models';

/** A made-up menu: the api asks it at home, and a phone opens it from outside. */
export const MENU: MenuSettings = { address: 'http://menu.test:8080', pages: 'https://menu.example.com' };

/** What there is to eat and to buy in the week of the samples. */
export const KITCHEN: Kitchen = {
  address: MENU.pages,
  readAt: new Date('2027-01-04T05:59:00Z'),
  from: '2027-01-04',
  days: [
    {
      day: '2027-01-04',
      lunch: null,
      dinner: {
        servings: 2,
        dishes: [
          { id: 'gnocchi-al-pesto', title: 'Gnocchi al pesto', minutes: 40 },
          { id: 'spinaci-al-limone', title: 'Spinaci al limone', minutes: 10 },
        ],
      },
    },
    {
      day: '2027-01-06',
      lunch: { servings: 4, dishes: [{ id: 'zuppa-di-ceci', title: 'Zuppa di ceci', minutes: 55 }] },
      dinner: null,
    },
  ],
  shopping: [
    {
      name: 'Patata',
      namePlural: 'Patate',
      pieces: null,
      aisle: 'produce',
      status: 'to_buy',
      recipeId: 'gnocchi-al-pesto',
    },
    {
      name: 'Farina',
      namePlural: null,
      pieces: null,
      aisle: 'at_home',
      status: 'to_check',
      recipeId: 'gnocchi-al-pesto',
    },
    {
      name: 'Limone',
      namePlural: 'Limoni',
      pieces: 0.5,
      aisle: 'produce',
      status: 'to_buy',
      recipeId: 'spinaci-al-limone',
    },
    {
      name: 'Uovo',
      namePlural: 'Uova',
      pieces: 3,
      aisle: 'dairy_and_eggs',
      status: 'to_buy',
      recipeId: 'zuppa-di-ceci',
    },
    { name: 'Caffè', namePlural: null, pieces: null, aisle: 'shelf', status: 'to_buy', recipeId: null },
  ],
};

/** What menu says of a recipe besides what the api reads. */
const REST_OF_A_RECIPE = { tags: ['primo'], stimuli: ['hands'], audience: 'everyone', servings: 4 };

/** What menu answers about that week: all of its days, also the ones with nothing planned. */
export const PLAN_ANSWER = {
  days: [
    {
      day: '2027-01-04',
      dinner: {
        servings: 2,
        dishes: [
          { ...REST_OF_A_RECIPE, id: 'gnocchi-al-pesto', title: 'Gnocchi al pesto', totalMinutes: 40 },
          { ...REST_OF_A_RECIPE, id: 'spinaci-al-limone', title: 'Spinaci al limone', totalMinutes: 10 },
        ],
      },
    },
    { day: '2027-01-05' },
    {
      day: '2027-01-06',
      lunch: {
        servings: 4,
        dishes: [{ ...REST_OF_A_RECIPE, id: 'zuppa-di-ceci', title: 'Zuppa di ceci', totalMinutes: 55 }],
      },
    },
    { day: '2027-01-07' },
    { day: '2027-01-08' },
    { day: '2027-01-09' },
    { day: '2027-01-10' },
  ],
  proteins: [{ food: 'legumes', portions: 1, weekly: 3 }],
};

/** What it answers about the shopping list: with what is already taken. */
export const SHOPPING_ANSWER = {
  items: [
    {
      id: 1,
      name: 'Patata',
      namePlural: 'Patate',
      quantity: 500,
      unit: 'g',
      wholeOnly: false,
      aisle: 'produce',
      status: 'to_buy',
      recipe: { id: 'gnocchi-al-pesto', title: 'Gnocchi al pesto', servings: 2 },
    },
    {
      id: 2,
      name: 'Farina',
      quantity: 100,
      unit: 'g',
      wholeOnly: false,
      aisle: 'at_home',
      status: 'to_check',
      recipe: { id: 'gnocchi-al-pesto', title: 'Gnocchi al pesto', servings: 2 },
    },
    {
      id: 5,
      name: 'Limone',
      namePlural: 'Limoni',
      quantity: 0.5,
      unit: 'piece',
      wholeOnly: false,
      aisle: 'produce',
      status: 'to_buy',
      recipe: { id: 'spinaci-al-limone', title: 'Spinaci al limone', servings: 2 },
    },
    {
      id: 6,
      name: 'Uovo',
      namePlural: 'Uova',
      quantity: 2,
      quantityMax: 3,
      unit: 'piece',
      wholeOnly: true,
      aisle: 'dairy_and_eggs',
      status: 'to_buy',
      recipe: { id: 'zuppa-di-ceci', title: 'Zuppa di ceci', servings: 4 },
    },
    { id: 3, name: 'Basilico', wholeOnly: false, aisle: 'produce', status: 'taken' },
    { id: 4, name: 'Caffè', amountText: 'due pacchi', wholeOnly: false, aisle: 'shelf', status: 'to_buy' },
  ],
};
