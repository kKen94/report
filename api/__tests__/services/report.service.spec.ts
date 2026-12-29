import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { deps, initDeps } from '@deps';
import type { Deps, Trip } from '@models';
import {
  ReportService,
  calendarService,
  deadlineService,
  departureService,
  houseService,
  newsService,
  parcelService,
  placeService,
  savedStoryService,
  tripService,
  weatherService,
} from '@services';
import { HOUSE } from '../mocks/house.mock.ts';
import { BOOK_TO_READ, FILM_TO_READ } from '../mocks/news.mock.ts';
import { ISLAND, TOWN } from '../mocks/place.mock.ts';
import { TOKEN } from '../mocks/secret.mock.ts';
import { NEW_TRIP } from '../mocks/trip.mock.ts';
import { sampleDeadline, sampleParcel, sampleReport, sampleTrip, wholeDay } from '../support/sample-report.ts';
import { at, sampleWeather } from '../support/sample-weather.ts';

// The other services are replaced here: what matters is that the report puts them together, for one place and one moment.
describe('Given the report service', () => {
  const { calendars } = sampleReport();
  const days = [{ day: '2027-01-04', appointments: [wholeDay('Ferie')] }];
  const deadlines = [sampleDeadline()];
  const news = { day: '2027-01-04', gatheredAt: at(6), stories: [FILM_TO_READ], earlier: ['2027-01-03'] };
  let bound: Deps;

  beforeEach(() => {
    bound = deps();
    vi.spyOn(calendarService, 'list').mockResolvedValue(calendars);
    vi.spyOn(calendarService, 'agenda').mockResolvedValue(days);
    vi.spyOn(departureService, 'on').mockImplementation(agenda => agenda);
    vi.spyOn(deadlineService, 'list').mockResolvedValue(deadlines);
    vi.spyOn(parcelService, 'list').mockResolvedValue([sampleParcel()]);
    vi.spyOn(weatherService, 'read').mockResolvedValue(sampleWeather());
    vi.spyOn(tripService, 'list').mockResolvedValue([]);
    vi.spyOn(houseService, 'read').mockReturnValue(HOUSE);
    vi.spyOn(newsService, 'read').mockResolvedValue(news);
    vi.spyOn(savedStoryService, 'list').mockResolvedValue([BOOK_TO_READ, FILM_TO_READ]);
  });

  afterEach(() => {
    initDeps(bound);
  });

  it('Then it has everything, for the place and the days there', async () => {
    expect.assertions(7);
    const tokyo = { ...TOWN, id: 2, timeZone: 'Asia/Tokyo' };
    vi.spyOn(placeService, 'list').mockResolvedValue({ current: tokyo, recent: [TOWN] });

    // Six in the evening in Rome, two in the morning of the day after in Tokyo.
    await expect(new ReportService().write(at(18))).resolves.toEqual({
      writtenAt: at(18),
      place: tokyo,
      recentPlaces: [TOWN],
      weather: sampleWeather(),
      calendars,
      days,
      deadlines,
      parcels: [sampleParcel()],
      trips: [],
      house: HOUSE,
      news,
      savedStories: [BOOK_TO_READ.id, FILM_TO_READ.id],
      assistant: false,
    });
    expect(weatherService.read).toHaveBeenCalledExactlyOnceWith(tokyo, at(18));
    expect(calendarService.agenda).toHaveBeenCalledExactlyOnceWith({
      from: '2027-01-05',
      to: '2027-03-06',
      timeZone: 'Asia/Tokyo',
    });
    expect(deadlineService.list).toHaveBeenCalledExactlyOnceWith(at(18));
    expect(parcelService.list).toHaveBeenCalledExactlyOnceWith(at(18));
    expect(tripService.list).toHaveBeenCalledExactlyOnceWith(at(18));
    expect(newsService.read).toHaveBeenCalledExactlyOnceWith('Asia/Tokyo', at(18));
  });

  it('Then the appointments have when to leave for them, from where the person is', async () => {
    expect.assertions(2);
    vi.spyOn(placeService, 'list').mockResolvedValue({ current: TOWN, recent: [] });
    const said = [{ day: '2027-01-04', appointments: [] }];
    vi.mocked(departureService.on).mockReturnValue(said);

    await expect(new ReportService().write(at(18))).resolves.toMatchObject({ days: said });
    expect(departureService.on).toHaveBeenCalledExactlyOnceWith(days, TOWN);
  });

  it.each([
    ['is one, when the MCP server has its token', TOKEN, true],
    ['is none, when it has not', undefined, false],
  ])('Then it says that there %s, among who writes in it', async (_case, mcpToken, assistant) => {
    expect.assertions(1);
    initDeps({ ...bound, environment: { ...bound.environment, mcpToken } });
    vi.spyOn(placeService, 'list').mockResolvedValue({ current: null, recent: [] });

    await expect(new ReportService().write(at(18))).resolves.toMatchObject({ assistant });
  });

  it('Then of the trips only the next one has the weather there', async () => {
    expect.assertions(2);
    const [next, after] = [1, 2].map(id => ({ id, ...NEW_TRIP }));
    const there = sampleWeather({ readAt: at(17) });
    vi.spyOn(placeService, 'list').mockResolvedValue({ current: null, recent: [] });
    vi.mocked(tripService.list).mockResolvedValue([next, after] as Trip[]);
    vi.mocked(weatherService.read).mockResolvedValue(there);

    await expect(new ReportService().write(at(18))).resolves.toMatchObject({
      trips: [sampleTrip({ weather: there }), sampleTrip({ id: 2 })],
    });
    expect(weatherService.read).toHaveBeenCalledExactlyOnceWith(ISLAND, at(18));
  });

  it('Then before any place is chosen it has the rest, and the days are the ones in Rome', async () => {
    expect.assertions(3);
    vi.spyOn(placeService, 'list').mockResolvedValue({ current: null, recent: [] });

    await expect(new ReportService().write()).resolves.toMatchObject({ place: null, weather: null, days });
    expect(weatherService.read).not.toHaveBeenCalled();
    expect(vi.mocked(calendarService.agenda).mock.calls[0]?.[0].timeZone).toBe('Europe/Rome');
  });
});
