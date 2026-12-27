import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ReportService, calendarService, deadlineService, placeService, weatherService } from '@services';
import { TOWN } from '../mocks/place.mock.ts';
import { sampleDeadline, sampleReport, wholeDay } from '../support/sample-report.ts';
import { at, sampleWeather } from '../support/sample-weather.ts';

// The other services are replaced here: what matters is that the report puts them together, for one place and one moment.
describe('Given the report service', () => {
  const { calendars } = sampleReport();
  const days = [{ day: '2027-01-04', appointments: [wholeDay('Ferie')] }];
  const deadlines = [sampleDeadline()];

  beforeEach(() => {
    vi.spyOn(calendarService, 'list').mockResolvedValue(calendars);
    vi.spyOn(calendarService, 'agenda').mockResolvedValue(days);
    vi.spyOn(deadlineService, 'list').mockResolvedValue(deadlines);
    vi.spyOn(weatherService, 'read').mockResolvedValue(sampleWeather());
  });

  it('Then it has everything, for the place and the days there', async () => {
    expect.assertions(4);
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
    });
    expect(weatherService.read).toHaveBeenCalledExactlyOnceWith(tokyo, at(18));
    expect(calendarService.agenda).toHaveBeenCalledExactlyOnceWith({
      from: '2027-01-05',
      to: '2027-03-06',
      timeZone: 'Asia/Tokyo',
    });
    expect(deadlineService.list).toHaveBeenCalledExactlyOnceWith(at(18));
  });

  it('Then before any place is chosen it has the rest, and the days are the ones in Rome', async () => {
    expect.assertions(3);
    vi.spyOn(placeService, 'list').mockResolvedValue({ current: null, recent: [] });

    await expect(new ReportService().write()).resolves.toMatchObject({ place: null, weather: null, days });
    expect(weatherService.read).not.toHaveBeenCalled();
    expect(vi.mocked(calendarService.agenda).mock.calls[0]?.[0].timeZone).toBe('Europe/Rome');
  });
});
