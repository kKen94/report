import type { AppointmentDto, HouseDto, NewsDto, ReportDto, TripDto, WeatherDayDto, WeatherDto } from 'dto';

/**
 * The report as the api writes it: the dto package's {@link ReportDto}. One that a phone kept may be of a release that
 * did not know the trips yet.
 */
export type ReportAnswer = Omit<ReportDto, 'trips'> & Partial<Pick<ReportDto, 'trips'>>;

/** Its weather, a day of it, an appointment of its days, a trip, the services at home and the news. */
export type WeatherAnswer = WeatherDto;
export type WeatherDayAnswer = WeatherDayDto;
export type AppointmentAnswer = AppointmentDto;
export type TripAnswer = TripDto;
export type HouseAnswer = HouseDto;
export type NewsAnswer = NewsDto;
