import { StayDto, TripDto } from 'dto';
import type { AssistantTrip, ReportTrip, Trip } from '@models';
import { toWeekday } from './day.mapper.ts';
import { toPlaceDto } from './place.mapper.ts';
import { toAssistantStay } from './stay.mapper.ts';
import { toWeatherDto } from './weather.mapper.ts';

/**
 * @param trip - a trip of the report.
 * @returns the dto the client reads: what nobody has said is left out.
 */
export function toTripDto({ id, name, place, firstDay, lastDay, note, stays, weather }: ReportTrip): TripDto {
  return Object.assign(new TripDto(), {
    id,
    name,
    place: toPlaceDto(place),
    firstDay,
    lastDay,
    note: note ?? undefined,
    stays: stays.map(stay => Object.assign(new StayDto(), toAssistantStay(stay))),
    weather: weather === null ? undefined : toWeatherDto(weather),
  } satisfies TripDto);
}

/**
 * @param trip - a trip from TripService.
 * @returns what the assistant reads of it: with the days of the week, and with how many nights each stay is.
 */
export function toAssistantTrip({ id, name, place, firstDay, lastDay, note, stays }: Trip): AssistantTrip {
  return {
    id,
    name,
    place: place.area === null ? place.name : `${place.name}, ${place.area}`,
    firstDay,
    firstWeekday: toWeekday(firstDay),
    lastDay,
    lastWeekday: toWeekday(lastDay),
    note: note ?? undefined,
    stays: stays.map(stay => ({
      ...toAssistantStay(stay),
      nights: Temporal.PlainDate.from(stay.from).until(stay.to).days,
    })),
  };
}
