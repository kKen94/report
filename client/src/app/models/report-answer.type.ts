import type { AppointmentDto, ReportDto, WeatherDayDto, WeatherDto } from 'dto';

/** The report as the api writes it: the dto package's {@link ReportDto}. */
export type ReportAnswer = ReportDto;

/** Its weather, a day of it, and an appointment of its days. */
export type WeatherAnswer = WeatherDto;
export type WeatherDayAnswer = WeatherDayDto;
export type AppointmentAnswer = AppointmentDto;
