import type { Condition } from './condition.type';

/** A stretch of the day line, in hundredths of its length. */
interface LineStretch {
  from: number;
  size: number;
}

/** A part of the day line with its colour. */
export interface LinePart extends LineStretch {
  hue: number;
  tone: 'strong' | 'gold' | 'shape';
}

/** A part of the day line when something falls, or hides the view. */
export interface WetPart extends LineStretch {
  condition: Condition;
  /** Its drawing, and how far from one to the next, in pixels. */
  mark: { step: number; path: string };
}

/** The day, from the sunrise to the sunset: a midnight to the next one, where there is neither. */
export interface DayLine {
  from: number;
  to: number;
  /** Whether it is tomorrow's: after the sunset today has nothing left to show. */
  isTomorrow: boolean;
  /** The hours at its two ends. */
  start: string;
  end: string;
  /** What the two ends are, for who does not see the line. */
  startName: string;
  endName: string;
  parts: readonly LinePart[];
  wet: readonly WetPart[];
  /** Where the appointments start, in hundredths. */
  dots: readonly number[];
}
