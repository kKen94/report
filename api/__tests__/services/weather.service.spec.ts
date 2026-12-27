import { describe, expect, it, vi } from 'vitest';
import { logger } from '@helpers';
import { openMeteoIntegration } from '@integrations';
import { ServiceUnavailableError } from '@models';
import { forecastRepository } from '@repositories';
import { WeatherService } from '@services';
import { TOWN } from '../mocks/place.mock.ts';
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
    it('Then the one that comes is kept', async () => {
      expect.assertions(2);
      vi.spyOn(openMeteoIntegration, 'forecast').mockResolvedValue(sampleForecast());
      const save = vi.spyOn(forecastRepository, 'save').mockResolvedValue();

      await expect(new WeatherService().refresh(TOWN, at(9))).resolves.toBe(true);
      expect(save).toHaveBeenCalledExactlyOnceWith(TOWN.id, { readAt: at(9), forecast: sampleForecast() });
    });

    it('Then when none comes the one before stays, and the log says why', async () => {
      expect.assertions(3);
      const error = new ServiceUnavailableError('Open-Meteo does not answer (ENOTFOUND)');
      vi.spyOn(openMeteoIntegration, 'forecast').mockRejectedValue(error);
      const save = vi.spyOn(forecastRepository, 'save');
      const warn = vi.spyOn(logger, 'warn');

      await expect(new WeatherService().refresh(TOWN)).resolves.toBe(false);
      expect(save).not.toHaveBeenCalled();
      expect(warn).toHaveBeenCalledExactlyOnceWith('The weather was not refreshed', { reason: error.message });
    });
  });
});
