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
  /** The part of the page it leads to; nothing for its top. */
  fragment?: string;
  /** What the tile and the page have in common, so one opens into the other; nothing when they do not. */
  opening?: string;
}
