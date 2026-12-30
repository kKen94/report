/** What the weather measures at a moment, with what its drawing shows. */
export type Measure = {
  /** What it is, for who does not see the drawing. */
  name: string;
  title: string;
  text: string;
} & (
  | {
      kind: 'wind';
      /** Where it comes from, in degrees from the north, clockwise; nothing when nobody knows. */
      from: number | undefined;
    }
  | {
      kind: 'falls' | 'humidity';
      /** How likely, or how much, in hundredths. */
      share: number;
    }
  | {
      kind: 'rays';
      /** The UV index. */
      index: number;
    }
  | {
      kind: 'sun';
      /** How far the sun is on its way, from 0 (sunrise) to 1 (sunset); nothing when it is under the horizon. */
      way: number | undefined;
    }
  | { kind: 'moon' }
);
