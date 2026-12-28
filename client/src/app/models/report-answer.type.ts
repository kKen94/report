import type { AppointmentDto, HouseDto, NewsDto, ReportDto, TripDto, WeatherDayDto, WeatherDto } from 'dto';

/**
 * The report as the api writes it: the dto package's {@link ReportDto}. One that a phone kept may be of a release that
 * did not know the parcels, the trips or the winds yet, nor say whether there is an assistant.
 */
export type ReportAnswer = Omit<ReportDto, 'parcels' | 'trips' | 'assistant' | 'weather'> &
  Partial<Pick<ReportDto, 'parcels' | 'assistant'>> & { trips?: TripAnswer[]; weather?: WeatherAnswer };

/** Its weather, a day of it, an appointment of its days, a trip, the services at home and the news. */
export type WeatherAnswer = Omit<WeatherDto, 'winds'> & Partial<Pick<WeatherDto, 'winds'>>;
export type WeatherDayAnswer = WeatherDayDto;
export type AppointmentAnswer = AppointmentDto;
export type TripAnswer = Omit<TripDto, 'weather'> & { weather?: WeatherAnswer };
export type HouseAnswer = HouseDto;
export type NewsAnswer = NewsDto;
