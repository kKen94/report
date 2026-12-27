import type { WetPart } from './day-line.model';

/** Some hours in a row when the same thing falls, or hides the view. */
export interface WetSpell extends Pick<WetPart, 'condition' | 'mark'> {
  from: number;
  to: number;
}
