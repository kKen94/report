import { PlaceDto, PlaceListDto } from 'dto';
import type { AssistantPlace, Place } from '@models';

/**
 * @param place - a place.
 * @returns the dto the client reads: without an area, when nobody knows it.
 */
export function toPlaceDto({ area, ...place }: Place): PlaceDto {
  return Object.assign(new PlaceDto(), { ...place, area: area ?? undefined } satisfies PlaceDto);
}

/**
 * @param place - a place.
 * @returns what the assistant reads of it: what tells it from another, and not where it is on the map.
 */
export function toAssistantPlace({ id, name, area, timeZone }: Place): AssistantPlace {
  return { id, name, area: area ?? undefined, timeZone };
}

/**
 * @param places - the places a search found.
 * @returns the dto `GET /api/places` answers with.
 */
export function toPlaceListDto(places: readonly Place[]): PlaceListDto {
  return Object.assign(new PlaceListDto(), { places: places.map(place => toPlaceDto(place)) });
}

/**
 * @param dto - the place the client chose.
 * @returns the place, as the services take it.
 */
export function toPlace({ id, name, area, latitude, longitude, timeZone }: PlaceDto): Place {
  return { id, name, area: area ?? null, latitude, longitude, timeZone };
}
