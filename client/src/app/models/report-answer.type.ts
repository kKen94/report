import type { AppointmentDto, HouseDto, KitchenDto, NewsDto, ReportDto, TripDto, WeatherDayDto, WeatherDto } from 'dto';

/**
 * The report as the api writes it: the dto package's {@link ReportDto}. One that a phone kept may be of a release that
 * did not know the parcels or the trips yet.
 */
export type ReportAnswer = Omit<ReportDto, 'parcels' | 'trips'> & Partial<Pick<ReportDto, 'parcels' | 'trips'>>;

/** Its weather, a day of it, an appointment of its days, a trip, the services at home, what there is to eat and the news. */
export type WeatherAnswer = WeatherDto;
export type WeatherDayAnswer = WeatherDayDto;
export type AppointmentAnswer = AppointmentDto;
export type TripAnswer = TripDto;
export type HouseAnswer = HouseDto;
export type KitchenAnswer = KitchenDto;
export type NewsAnswer = NewsDto;
