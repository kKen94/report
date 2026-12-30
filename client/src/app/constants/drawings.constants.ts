/** What the drawings of the pages are made of: where each piece is, and how large it is. */
export const DRAWINGS = {
  /** The drawings of the scene of the sky; positions in hundredths of its width, the rest in pixels. */
  SCENE: {
    /** The drops of the rain: the first ones cover a phone, the others fill the gaps of a wide screen. */
    DROPS: 72,
    PHONE_DROPS: 46,
    /** The radius of the shade over the moon, a little more than its disc's, or the edge would show around it. */
    MOON_SHADE_RADIUS: 29.6,
    /** `x`, `y`, how far along its fall it starts, and the size. */
    FLAKES: [
      [5, 4, 0, 11],
      [12, 12, 0.38, 9],
      [19, 0, 0.77, 12],
      [27, 9, 0.15, 9],
      [34, 3, 0.54, 11],
      [42, 14, 0.92, 9],
      [49, 6, 0.31, 12],
      [57, 0, 0.69, 9],
      [64, 11, 0.08, 11],
      [72, 4, 0.46, 9],
      [80, 13, 0.85, 12],
      [88, 2, 0.23, 9],
      [95, 8, 0.62, 11],
    ],
    /** The bands of the fog: `x`, `y` in two-hundredths of the height, the width in hundredths, the height. */
    BANDS: [
      [-8, 18, 50, 15],
      [34, 32, 76, 20],
      [-10, 56, 68, 22],
      [60, 74, 52, 16],
      [-14, 92, 60, 19],
      [22, 110, 90, 25],
      [58, 142, 54, 18],
      [-8, 150, 72, 22],
      [36, 178, 74, 15],
    ],
    /** `x`, `y` and the size. */
    STARS: [
      [8, 34, 4],
      [19, 74, 3],
      [31, 26, 5],
      [40, 98, 3],
      [53, 30, 4],
      [64, 18, 3],
      [58, 104, 4],
      [70, 62, 3],
      [80, 36, 5],
      [91, 66, 3],
      [76, 112, 4],
      [88, 130, 3],
      [12, 128, 4],
      [27, 146, 3],
      [66, 152, 3],
    ],
    /** The reflections of a bright sun: how far along the line that starts from it, the radius, whether it is warm. */
    GHOSTS: [
      { along: -0.42, radius: 9, warm: false },
      { along: 0.42, radius: 7, warm: true },
      { along: 0.58, radius: 16, warm: false },
      { along: 0.74, radius: 5, warm: true },
      { along: 0.94, radius: 23, warm: false },
    ],
  },
  /**
   * The newspapers drawn for the news, from the one with the fewest stories: where the picture is and how tall, how
   * thick the lines are, and where each one starts and how long it is. There is one for each story. The one with the
   * most starts lower: the sentence over it can take three lines.
   */
  PAPERS: [
    {
      top: 72,
      picture: 42,
      thickness: 9,
      lines: [
        { x: 70, y: 72, width: 78 },
        { x: 70, y: 88.5, width: 58 },
        { x: 70, y: 105, width: 70 },
        { x: 14, y: 123, width: 134 },
        { x: 14, y: 139, width: 96 },
      ],
    },
    {
      top: 72,
      picture: 36,
      thickness: 6,
      lines: [
        { x: 70, y: 72, width: 78 },
        { x: 70, y: 82, width: 70 },
        { x: 70, y: 92, width: 76 },
        { x: 70, y: 102, width: 52 },
        { x: 14, y: 112, width: 62 },
        { x: 86, y: 112, width: 62 },
        { x: 14, y: 122, width: 56 },
        { x: 86, y: 122, width: 60 },
        { x: 14, y: 132, width: 62 },
        { x: 86, y: 132, width: 50 },
        { x: 14, y: 142, width: 44 },
        { x: 86, y: 142, width: 34 },
      ],
    },
    {
      top: 77,
      picture: 32.5,
      thickness: 4.5,
      lines: [
        { x: 70, y: 77, width: 78 },
        { x: 70, y: 84, width: 66 },
        { x: 70, y: 91, width: 74 },
        { x: 70, y: 98, width: 70 },
        { x: 70, y: 105, width: 48 },
        { x: 14, y: 115, width: 40 },
        { x: 61, y: 115, width: 40 },
        { x: 108, y: 115, width: 40 },
        { x: 14, y: 122, width: 36 },
        { x: 61, y: 122, width: 38 },
        { x: 108, y: 122, width: 34 },
        { x: 14, y: 129, width: 39 },
        { x: 61, y: 129, width: 33 },
        { x: 108, y: 129, width: 40 },
        { x: 14, y: 136, width: 34 },
        { x: 61, y: 136, width: 40 },
        { x: 108, y: 136, width: 37 },
        { x: 14, y: 143, width: 26 },
        { x: 61, y: 143, width: 22 },
        { x: 108, y: 143, width: 18 },
      ],
    },
  ],
  /** The stars over the horizon drawn for the trips, by night. */
  HORIZON_STARS: [
    { x: 58, y: 84, radius: 2 },
    { x: 110, y: 62, radius: 1.6 },
    { x: 206, y: 56, radius: 2 },
    { x: 300, y: 58, radius: 1.6 },
    { x: 312, y: 84, radius: 1.6 },
  ],
  /** The front of the house: where its windows can be, the part of its place each takes, and the widest one. */
  FACADE: { LEFT: 84, TOP: 97, WIDTH: 56, HEIGHT: 52, SHARE: 8 / 13, WIDEST: 24 },
  /** The columns drawn for the money: where the first starts, how far the next one is, and how tall each is. */
  COLUMNS: { LEFT: 14, STEP: 28, HEIGHTS: [52, 68, 58, 80, 96] },
  /** The lines of the sheet drawn for the deadlines: how far down each is, and how long. */
  CHECKLIST_LINES: [
    { y: 87, width: 42 },
    { y: 109, width: 32 },
    { y: 131, width: 45 },
    { y: 153, width: 36 },
  ],
} as const;
