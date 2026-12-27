/** A place on the map the report can be written for. */
export interface Place {
  /** Its number in GeoNames. */
  id: number;
  name: string;
  /** Where it is, to tell it from others of the same name; `null` when the search does not say. */
  area: string | null;
  latitude: number;
  longitude: number;
  /** The IANA name of its time zone. */
  timeZone: string;
}
