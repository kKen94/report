import type { IconName } from './icon-name.type';

/** A page of the app, as the header, the bar at the bottom and the tiles link it. */
export interface NavLink {
  /** The page's path, such as `/oggi`. */
  path: string;
  /** Its name, in the link. */
  label: string;
  /** Its drawing, next to the name. */
  icon: IconName;
  /** The hue of its colours, on the wheel of oklch. */
  hue: number;
  /** Whether they are the ones of a yellow, which looks like one only when it is lighter and fuller than the others. */
  isBright?: boolean;
  /** The part of the page it leads to; nothing for its top. */
  fragment?: string;
  /** What the tile and the page have in common, so one opens into the other; nothing when they do not. */
  opening?: string;
}
