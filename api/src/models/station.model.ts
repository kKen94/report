/** A point on the map. */
export interface MapPoint {
  latitude: number;
  longitude: number;
}

/** The last temperature a weather station has measured. */
export interface StationReading extends MapPoint {
  /** When, in seconds since 1970. */
  at: number;
  /** In degrees Celsius. */
  temperature: number;
}

/** What the forecast says of the temperature at a point, in the hours around now. */
export interface PointForecast {
  /** How high the point is, in metres above the sea. */
  elevation: number;
  hours: { at: number; temperature: number | null }[];
}

/** How far off the forecast of a place was, as the stations around it said. */
export interface Correction {
  /** When they measured it, in seconds since 1970: the longer from then, the less it is worth. */
  at: number;
  /** The degrees the forecast was short of. */
  degrees: number;
  /** How many stations have said so. */
  stations: number;
}
