/** A place on the map the report can be written for. */
export interface Place {
  /** Its number in GeoNames; one below zero for a point the person's device was at, which has none there. */
  id: number;
  name: string;
  /** Where it is, to tell it from others of the same name; `null` when the search does not say. */
  area: string | null;
  latitude: number;
  longitude: number;
  /** The IANA name of its time zone. */
  timeZone: string;
}

/** A place, as the assistant reads it. */
export interface AssistantPlace extends Pick<Place, 'id' | 'name' | 'timeZone'> {
  area?: string;
}

/** Something on the map, as Photon gives it: its name, and the town, the district and the region it is in. */
export interface NamedThing {
  name?: string;
  city?: string;
  county?: string;
  state?: string;
}

/** A place, as Open-Meteo gives it: with its region and its province, when it has them. */
export interface FoundPlace extends Pick<Place, 'id' | 'name' | 'latitude' | 'longitude'> {
  feature_code?: string;
  timezone?: string;
  admin1?: string;
  admin2?: string;
  country?: string;
}
