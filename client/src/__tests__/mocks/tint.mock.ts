import type { Tint } from '@models';

/** The colours of a page at sunset, of one at night, and of a yellow one. */
export const DUSK_TINT: Tint = { hue: 48, chroma: 0.7, night: false };
export const NIGHT_TINT: Tint = { hue: 268, chroma: 1, night: true };
export const YELLOW_TINT: Tint = { hue: 95, chroma: 1, night: false, isBright: true };
