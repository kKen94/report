import type { Server } from 'node:http';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createApp } from '@app';
import { reportService } from '@services';
import { TOWN } from '../mocks/place.mock.ts';
import { closeServer, listenOnLoopback } from '../support/loopback-server.ts';
import { appointment, sampleDeadline, sampleReport, wholeDay } from '../support/sample-report.ts';
import { at, daysOf, hoursOf, sampleWeather } from '../support/sample-weather.ts';

// Through the real Koa app, on a real port: what matters here is what the client reads, and what is left out of it.
describe('Given GET /api/report', () => {
  let server: Server;

  beforeAll(async () => {
    server = await listenOnLoopback(createApp());
  });

  afterAll(async () => {
    await closeServer(server);
  });

  describe('When everything is known', () => {
    it('Then the report has it all, every moment in ISO 8601, and no cache keeps it', async () => {
      expect.assertions(3);
      vi.spyOn(reportService, 'write').mockResolvedValue(
        sampleReport({
          recentPlaces: [{ ...TOWN, id: 2, name: 'Città', area: null }],
          weather: sampleWeather({ hours: hoursOf([['rain', 1]]).slice(0, 1), days: daysOf(['rain']) }),
          days: [
            {
              day: '2027-01-04',
              appointments: [wholeDay('Ferie'), { ...appointment('Dentista', 9.5), where: 'Via Roma 1' }],
            },
          ],
          deadlines: [sampleDeadline({ note: 'Alle poste' }), sampleDeadline({ id: 2, doneAt: at(6) })],
        }),
      );

      const response = await request(server).get('/api/report');

      expect(response.status).toBe(200);
      expect(response.headers['cache-control']).toBe('no-store');
      expect(response.body).toStrictEqual({
        writtenAt: '2027-01-04T06:00:00.000Z',
        place: TOWN,
        recentPlaces: [{ id: 2, name: 'Città', latitude: 43.8, longitude: 11.25, timeZone: 'Europe/Rome' }],
        weather: {
          readAt: '2027-01-04T08:00:00.000Z',
          hours: [{ from: '2027-01-03T23:00:00.000Z', condition: 'rain', temperature: 8, chance: 0 }],
          days: [
            {
              day: '2027-01-04',
              from: '2027-01-03T23:00:00.000Z',
              condition: 'rain',
              low: 2,
              high: 9,
              daylight: 'sun',
              sunrise: '2027-01-04T06:45:00.000Z',
              sunset: '2027-01-04T15:45:00.000Z',
            },
          ],
          headlines: [{ from: '2027-01-03T23:00:00.000Z', lead: 'Sole fino alle 16:45.', rest: 'Serve la giacca.' }],
        },
        calendars: [{ name: 'Casa', readAt: '2027-01-04T05:54:00.000Z' }],
        days: [
          {
            day: '2027-01-04',
            appointments: [
              { id: 'calendar/Ferie', title: 'Ferie', allDay: true },
              {
                id: 'calendar/Dentista',
                title: 'Dentista',
                where: 'Via Roma 1',
                allDay: false,
                start: '2027-01-04T08:30:00.000Z',
                end: '2027-01-04T09:30:00.000Z',
              },
            ],
          },
        ],
        deadlines: [
          { id: 1, title: 'Pagare il bollo', day: '2027-01-04', note: 'Alle poste', done: false },
          { id: 2, title: 'Pagare il bollo', day: '2027-01-04', done: true },
        ],
      });
    });
  });

  describe('When something is not known', () => {
    it('Then it is left out: no field is null, and none is a zero in its place', async () => {
      expect.assertions(1);
      const hours = hoursOf([['cloud', 1]], { temperature: null, chance: null }).slice(0, 1);
      const days = daysOf(['cloud'], { daylight: 'never', sunrise: null, sunset: null }).map(day => ({
        ...day,
        low: null,
        high: null,
      }));
      vi.spyOn(reportService, 'write').mockResolvedValue(
        sampleReport({
          place: null,
          weather: sampleWeather({ hours, days, headlines: [] }),
          calendars: [{ key: 'home', name: null, readAt: null }],
        }),
      );

      const response = await request(server).get('/api/report');

      expect(response.body).toStrictEqual({
        writtenAt: '2027-01-04T06:00:00.000Z',
        recentPlaces: [],
        weather: {
          readAt: '2027-01-04T08:00:00.000Z',
          hours: [{ from: '2027-01-03T23:00:00.000Z', condition: 'cloud' }],
          days: [{ day: '2027-01-04', from: '2027-01-03T23:00:00.000Z', condition: 'cloud', daylight: 'never' }],
          headlines: [],
        },
        calendars: [{}],
        days: [],
        deadlines: [],
      });
    });

    it('Then a report without the weather has no weather at all', async () => {
      expect.assertions(1);
      vi.spyOn(reportService, 'write').mockResolvedValue(sampleReport({ weather: null }));

      const response = await request(server).get('/api/report');

      expect(response.body).not.toHaveProperty('weather');
    });
  });
});
