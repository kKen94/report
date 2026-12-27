import { CONSTANTS } from '@constants';

/**
 * Says how far the moon is from the sun in the sky, which makes its phase (Meeus, "Astronomical Algorithms", chapter
 * 48, shortened to the terms that move the shade by a pixel).
 *
 * @param instant - the moment, in milliseconds since 1970.
 * @returns the angle, in degrees: 0 is new, 90 the first quarter, 180 full, 270 the last quarter.
 */
export function moonAgeAt(instant: number): number {
  // The days since noon of 1 January 2000, in universal time.
  const days = instant / CONSTANTS.DAY_MS - 10_957.5;
  const sine = (degrees: number): number => Math.sin((degrees * Math.PI) / 180);
  const sun = 357.529 + 0.98560028 * days;
  const moon = 134.963 + 13.06499295 * days;
  const apart = 297.85 + 12.19074912 * days;
  const angle =
    apart +
    6.289 * sine(moon) +
    1.274 * sine(2 * apart - moon) +
    0.658 * sine(2 * apart) +
    0.214 * sine(2 * moon) -
    2.1 * sine(sun) -
    0.02 * sine(2 * sun);
  return ((angle % 360) + 360) % 360;
}

/**
 * Draws the part of the moon in the shade, over a disc of radius 29 around the origin.
 *
 * @param age - the angle from {@link moonAgeAt}.
 * @returns the path, for a moon that grows from the right, and whether to flip it: a waning one is lit from the left.
 */
export function moonShadeOf(age: number): { path: string; isWaning: boolean } {
  // A little more than the disc, or its edge would show around the shade.
  const radius = 29.6;
  const bulge = (radius * Math.abs(Math.cos((age * Math.PI) / 180))).toFixed(1);
  const isLessThanHalf = age < 90 || age > 270;
  const path =
    `M0-${radius}A${radius} ${radius} 0 0 0 0 ${radius}` +
    `A${bulge} ${radius} 0 0 ${isLessThanHalf ? 0 : 1} 0-${radius}z`;
  return { path, isWaning: age >= 180 };
}
