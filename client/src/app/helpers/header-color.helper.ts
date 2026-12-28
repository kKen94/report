import { CONSTANTS } from '@constants';
import type { Tint } from '@models';

/**
 * Writes the colour of the header, for the bar of the phone over it: the same as `--ground` in styles.css, which a
 * browser does not give out as a value.
 *
 * @param tint - the colours of the page.
 * @param isDark - whether the page is in its dark theme.
 * @returns the colour.
 */
export function headerColorOf({ hue, chroma, night, isBright }: Tint, isDark: boolean): string {
  const ground = isBright ? CONSTANTS.BRIGHT_GROUND : CONSTANTS.GROUND;
  const { lightness, colour } = ground[isDark || night ? 'dark' : 'light'];
  return `oklch(${lightness}% ${(colour * chroma).toFixed(4)} ${hue})`;
}
