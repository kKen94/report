import { CONSTANTS } from '@constants';

/**
 * Scatters the drops of the rain: always the same, and with no pattern the eye finds.
 *
 * @returns each drop: where it falls, in hundredths of the width, how much lower than the clouds it starts, in pixels,
 *   and how far along its fall it is at the beginning, from 0 to 1.
 */
export function rainDrops(): { x: number; y: number; along: number }[] {
  const { DROPS, PHONE_DROPS } = CONSTANTS.SCENE;
  return Array.from({ length: DROPS }, (_, index) => ({
    x: (index < PHONE_DROPS ? 3 + index * 2.13 : 4 + (index - PHONE_DROPS) * 3.7) + scattered(index, 1) * 1.2,
    y: scattered(index, 2) * 14,
    along: (index * 0.618 + scattered(index, 3) * 0.12) % 1,
  }));
}

/**
 * @param index - the number of the thing to scatter.
 * @param series - which of its values.
 * @returns a number from 0 to 1, always the same for the same two.
 */
function scattered(index: number, series: number): number {
  const wave = Math.sin(index * 12.9898 + series) * 43_758.5453;
  return wave - Math.floor(wave);
}
