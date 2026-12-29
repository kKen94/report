import type { AppointmentDto, HouseDto, NewsDto, ReportDto, StoryDto, TripDto, WeatherDayDto, WeatherDto } from 'dto';

/**
 * The report as the api writes it: the dto package's {@link ReportDto}. One that a phone kept may be of a release that
 * did not know the parcels, the trips, the winds or the saved stories yet, nor say whether there is an assistant.
 */
export type ReportAnswer = Omit<ReportDto, 'parcels' | 'trips' | 'assistant' | 'weather' | 'news' | 'savedStories'> &
  Partial<Pick<ReportDto, 'parcels' | 'assistant' | 'savedStories'>> & {
    trips?: TripAnswer[];
    weather?: WeatherAnswer;
    news?: NewsAnswer;
  };

/** Its weather, a day of it, an appointment of its days, a trip, the services at home, the news and one of them. */
export type WeatherAnswer = Omit<WeatherDto, 'winds'> & Partial<Pick<WeatherDto, 'winds'>>;
export type WeatherDayAnswer = WeatherDayDto;
export type AppointmentAnswer = AppointmentDto;
export type TripAnswer = Omit<TripDto, 'weather'> & { weather?: WeatherAnswer };
export type HouseAnswer = HouseDto;
export type NewsAnswer = Omit<NewsDto, 'stories' | 'earlier'> &
  Partial<Pick<NewsDto, 'earlier'>> & { stories: StoryAnswer[] };
export type StoryAnswer = Omit<StoryDto, 'publishedAt'> & Partial<Pick<StoryDto, 'publishedAt'>>;
