import type { Condition } from './condition.type';
import type { Light } from './light.type';

/** The colours of a page. */
export interface Tint {
  /** The hue, on the wheel of oklch. */
  hue: number;
  /** How much colour there is: 1 is the usual, 0 is grey. */
  chroma: number;
  /** Whether the page's drawing is dark in both themes. */
  night: boolean;
  /** Whether it is a yellow, which looks like one only when it is lighter and fuller than the others. */
  isBright?: boolean;
}

/** The sky of a moment. */
export interface Sky extends Tint {
  /** What it does; nothing when nobody knows. */
  condition: Condition | undefined;
  light: Light;
  /** How far the sun, or the moon, is on its way: 0 as it rises, 1 as it sets. */
  way: number;
}
