import { ReportDto } from 'dto';
import type { Report } from '@models';
import { toAgendaDayDto, toCalendarDto } from './agenda.mapper.ts';
import { toDeadlineDto } from './deadline.mapper.ts';
import { toHouseDto } from './house.mapper.ts';
import { toKitchenDto } from './kitchen.mapper.ts';
import { toNewsDto } from './news.mapper.ts';
import { toParcelDto } from './parcel.mapper.ts';
import { toPlaceDto } from './place.mapper.ts';
import { toTripDto } from './trip.mapper.ts';
import { toWeatherDto } from './weather.mapper.ts';

/**
 * @param report - the report from ReportService.
 * @returns the dto the client draws every page from.
 */
export function toReportDto(report: Report): ReportDto {
  const { writtenAt, place, recentPlaces, weather, calendars, days, deadlines } = report;
  const { parcels, trips, house, kitchen, news } = report;
  return Object.assign(new ReportDto(), {
    writtenAt: writtenAt.toISOString(),
    place: place === null ? undefined : toPlaceDto(place),
    recentPlaces: recentPlaces.map(recent => toPlaceDto(recent)),
    weather: weather === null ? undefined : toWeatherDto(weather),
    calendars: calendars.map(calendar => toCalendarDto(calendar)),
    days: days.map(day => toAgendaDayDto(day)),
    deadlines: deadlines.map(deadline => toDeadlineDto(deadline)),
    parcels: parcels.map(parcel => toParcelDto(parcel)),
    trips: trips.map(trip => toTripDto(trip)),
    house: house === null ? undefined : toHouseDto(house),
    kitchen: kitchen === null ? undefined : toKitchenDto(kitchen),
    news: news === null ? undefined : toNewsDto(news),
  } satisfies ReportDto);
}
