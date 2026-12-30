import type { Condition } from './condition.type';
import type { IconName } from './icon-name.type';

/** Something that can fall from the sky. */
export interface WeatherFall {
  /** The measure of an hour that says how much of it falls. */
  id: 'rain' | 'snow';
  icon: IconName;
  name: string;
  /** What to say of an hour in which it may fall, and nobody knows how much: `può piovere`. */
  may: string;
  /** What it is measured in: `mm`. */
  unit: string;
  /** The weathers in which it falls. */
  conditions: readonly Condition[];
}
