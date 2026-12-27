import type { IconName } from './icon-name.type';

/** How a weather is called, and drawn. */
export interface ConditionLook {
  word: string;
  icon: IconName;
  /** The drawing for an hour without the sun. */
  night: IconName;
  /** What is over the sun: nothing much, the clouds of a grey sky, or the fog. */
  cover: 'open' | 'grey' | 'fog';
  /** What falls, if anything does, from a grey sky. */
  falls: 'rain' | 'snow' | null;
}
