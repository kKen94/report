/**
 * The values some fields choose from. The decorators check them and the types are made of them, so the two cannot
 * disagree. They are the api's own (`CONSTANTS` in api/src/constants.ts), which this package may not import; a spec
 * compares the two (api/__tests__/contract/openapi.spec.ts).
 */
export const REPORT_VALUES = {
  CONDITIONS: ['clear', 'partly', 'cloud', 'drizzle', 'shower', 'rain', 'storm', 'snow', 'fog'],
  DAYLIGHTS: ['sun', 'always', 'never'],
  SERVICE_STATES: ['up', 'down', 'maintenance', 'unwatched'],
  PARCEL_STEPS: ['ordered', 'sent', 'out', 'ready'],
  AISLES: ['produce', 'dairy_and_eggs', 'shelf', 'meat_and_fish', 'asian_shop', 'at_home', 'not_bought'],
  SHOPPING_STATUSES: ['to_check', 'to_buy'],
} as const;
