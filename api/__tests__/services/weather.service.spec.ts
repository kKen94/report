import { beforeEach, describe, expect, it, vi } from 'vitest';
import { logger } from '@helpers';
import { meteoHubIntegration, openMeteoIntegration } from '@integrations';
import { ServiceUnavailableError } from '@models';
import { forecastRepository } from '@repositories';
import { WeatherService } from '@services';
import { COAST, TOWN } from '../mocks/place.mock.ts';
import { AROUND, HOUR, SIX } from '../mocks/station.mock.ts';
import { at, sampleForecast } from '../support/sample-weather.ts';

// The repository and Open-Meteo are replaced here, at the service's edge.
describe('Given the weather service', () => {
  describe('When the weather is read', () => {
    it('Then it is the last one kept, with when it was read', async () => {
      expect.assertions(2);
      const find = vi
        .spyOn(forecastRepository, 'find')
        .mockResolvedValue({ readAt: at(8), forecast: sampleForecast() });

      await expect(new WeatherService().read(TOWN, at(9))).resolves.toMatchObject({ readAt: at(8) });
      expect(find).toHaveBeenCalledExactlyOnceWith(TOWN.id);
    });

    it('Then there is none for a place that never had one', async () => {
      expect.assertions(1);
      vi.spyOn(forecastRepository, 'find').mockResolvedValue(null);

      await expect(new WeatherService().read(TOWN, at(9))).resolves.toBeNull();
    });
  });

  describe('When a new forecast is asked for', () => {
    beforeEach(() => {
      vi.spyOn(meteoHubIntegration, 'temperatures').mockResolvedValue([]);
      vi.spyOn(openMeteoIntegration, 'forecast').mockResolvedValue(sampleForecast());
      vi.spyOn(forecastRepository, 'save').mockResolvedValue();
    });

    it('Then the one that comes is kept', async () => {
      expect.assertions(2);

      await expect(new WeatherService().refresh(TOWN, at(9))).resolves.toBe(true);
      expect(forecastRepository.save).toHaveBeenCalledExactlyOnceWith(TOWN.id, {
        readAt: at(9),
        forecast: sampleForecast(),
      });
    });

    it('Then when none comes the one before stays, and the log says why', async () => {
      expect.assertions(3);
      const error = new ServiceUnavailableError('Open-Meteo does not answer (ENOTFOUND)');
      vi.mocked(openMeteoIntegration.forecast).mockRejectedValue(error);
      const warn = vi.spyOn(logger, 'warn');

      await expect(new WeatherService().refresh(TOWN)).resolves.toBe(false);
      expect(forecastRepository.save).not.toHaveBeenCalled();
      expect(warn).toHaveBeenCalledExactlyOnceWith('The weather was not refreshed', { reason: error.message });
    });

    it('Then for a place nobody is in yet the stations are left alone', async () => {
      expect.assertions(3);

      await expect(new WeatherService().refreshAhead(TOWN, at(9))).resolves.toBe(true);
      expect(meteoHubIntegration.temperatures).not.toHaveBeenCalled();
      expect(forecastRepository.save).toHaveBeenCalledExactlyOnceWith(TOWN.id, {
        readAt: at(9),
        forecast: sampleForecast(),
      });
    });
  });

  describe('When there are weather stations around', () => {
    /** The correction that was kept. */
    const kept = (): unknown => vi.mocked(forecastRepository.save).mock.calls[0]?.[1].forecast.correction;

    beforeEach(() => {
      vi.spyOn(meteoHubIntegration, 'temperatures').mockResolvedValue([...AROUND]);
      vi.spyOn(openMeteoIntegration, 'forecast').mockResolvedValue(sampleForecast());
      vi.spyOn(openMeteoIntegration, 'temperatures').mockImplementation(async points =>
        Promise.resolve(
          points.map(() => ({ elevation: 50, hours: [0, 1].map(hour => ({ at: SIX + hour * HOUR, temperature: 6 })) })),
        ),
      );
      vi.spyOn(forecastRepository, 'save').mockResolvedValue();
      vi.spyOn(forecastRepository, 'find').mockResolvedValue(null);
    });

    it('Then the forecast is asked for at each of them, and kept with how far off it was', async () => {
      expect.assertions(3);

      await new WeatherService().refresh(TOWN, at(6));

      expect(meteoHubIntegration.temperatures).toHaveBeenCalledExactlyOnceWith(TOWN, at(6));
      expect(openMeteoIntegration.temperatures).toHaveBeenCalledExactlyOnceWith([
        TOWN,
        ...AROUND.map(reading => expect.objectContaining({ latitude: reading.latitude }) as typeof reading),
      ]);
      expect(kept()).toEqual({
        at: expect.closeTo(SIX) as number,
        degrees: expect.closeTo(-1.9, 1) as number,
        stations: 4,
      });
    });

    it.each([
      ['north', { latitude: 47.6 }],
      ['south', { latitude: 34.9 }],
      ['west', { longitude: 5.9 }],
      ['east', { longitude: 19.1 }],
      ['another side of the world', COAST],
    ])('Then beyond the rectangle Italy is in nobody asks for them: %s', async (_case, where) => {
      expect.assertions(2);

      await new WeatherService().refresh({ ...TOWN, ...where }, at(6));

      expect(meteoHubIntegration.temperatures).not.toHaveBeenCalled();
      expect(kept()).toBeUndefined();
    });

    // The README says who is told the town, and names these three: when the rectangle changes, it changes too.
    it.each([
      ['Zurich', { latitude: 47.37, longitude: 8.55 }],
      ['Sarajevo', { latitude: 43.85, longitude: 18.36 }],
      ['Tunis', { latitude: 36.82, longitude: 10.17 }],
    ])('Then inside it they are asked for even where there are none: %s', async (_case, where) => {
      expect.assertions(2);
      vi.mocked(meteoHubIntegration.temperatures).mockResolvedValue([]);
      const town = { ...TOWN, ...where };

      await new WeatherService().refresh(town, at(6));

      expect(meteoHubIntegration.temperatures).toHaveBeenCalledExactlyOnceWith(town, at(6));
      expect(kept()).toBeUndefined();
    });

    it('Then two are too few to ask anything more', async () => {
      expect.assertions(2);
      vi.mocked(meteoHubIntegration.temperatures).mockResolvedValue(AROUND.slice(0, 2));

      await new WeatherService().refresh(TOWN, at(6));

      expect(openMeteoIntegration.temperatures).not.toHaveBeenCalled();
      expect(kept()).toBeUndefined();
    });

    it('Then a forecast that says nothing of the place corrects nothing', async () => {
      expect.assertions(1);
      vi.mocked(openMeteoIntegration.temperatures).mockResolvedValue([]);

      await new WeatherService().refresh(TOWN, at(6));

      expect(kept()).toBeUndefined();
    });

    it.each([
      ['is still good for three hours', 3, true],
      ['is let go after them', 3.1, false],
    ])('Then when they do not answer the last correction %s, and the log says why', async (_case, hours, isGood) => {
      expect.assertions(3);
      const correction = { at: SIX, degrees: 1.5, stations: 7 };
      const readAt = at(6);
      vi.mocked(forecastRepository.find).mockResolvedValue({ readAt, forecast: { ...sampleForecast(), correction } });
      vi.mocked(meteoHubIntegration.temperatures).mockRejectedValue(
        new ServiceUnavailableError('Closed for the night'),
      );
      const warn = vi.spyOn(logger, 'warn');

      await expect(new WeatherService().refresh(TOWN, at(6 + hours))).resolves.toBe(true);
      expect(kept()).toEqual(isGood ? correction : undefined);
      expect(warn).toHaveBeenCalledExactlyOnceWith('The weather stations were not read', {
        reason: 'Closed for the night',
      });
    });

    it.each([
      ['there was no forecast', null],
      ['the forecast had none', { readAt: at(5), forecast: sampleForecast() }],
    ])('Then when they do not answer and %s, there is no correction', async (_case, saved) => {
      expect.assertions(1);
      vi.mocked(forecastRepository.find).mockResolvedValue(saved);
      vi.mocked(meteoHubIntegration.temperatures).mockRejectedValue(
        new ServiceUnavailableError('Closed for the night'),
      );

      await new WeatherService().refresh(TOWN, at(6));

      expect(kept()).toBeUndefined();
    });
  });
});
