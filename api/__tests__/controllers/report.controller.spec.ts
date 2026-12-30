import type { Server } from 'node:http';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createApp } from '@app';
import type { Appointment } from '@models';
import { reportService } from '@services';
import { HOUSE } from '../mocks/house.mock.ts';
import { BOOK_TO_READ, FILM_TO_READ } from '../mocks/news.mock.ts';
import { LAMP } from '../mocks/parcel.mock.ts';
import { ISLAND, TOWN } from '../mocks/place.mock.ts';
import { HUT, INN } from '../mocks/trip.mock.ts';
import { MEASURES, NO_MEASURES } from '../mocks/weather.mock.ts';
import { closeServer, listenOnLoopback } from '../support/loopback-server.ts';
import {
  appointment,
  sampleDeadline,
  sampleParcel,
  sampleReport,
  sampleTrip,
  wholeDay,
} from '../support/sample-report.ts';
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
          weather: sampleWeather({
            stations: 12,
            hours: hoursOf([['rain', 1]]).slice(0, 1),
            days: daysOf(['rain']),
            winds: [{ from: at(14).getTime(), to: at(18).getTime() }],
          }),
          days: [
            {
              day: '2027-01-04',
              appointments: [
                wholeDay('Ferie'),
                { ...appointment('Dentista', 9.5), where: 'Via Roma 1', departure: { at: at(9), minutes: 18 } },
                appointment('Cena', 20),
              ] as Appointment[],
            },
          ],
          deadlines: [sampleDeadline({ note: 'Alle poste' }), sampleDeadline({ id: 2, doneAt: at(6) })],
          parcels: [
            { id: 1, ...LAMP },
            sampleParcel({ id: 2, day: '2027-01-05', from: '10:00', to: '13:00', arrivedAt: at(6) }),
          ],
          trips: [
            sampleTrip({ stays: [INN], weather: sampleWeather({ hours: [], days: [], headlines: [] }) }),
            sampleTrip({ id: 2, note: null, stays: [HUT] }),
          ],
          house: HOUSE,
          news: {
            day: '2027-01-04',
            gatheredAt: at(6),
            stories: [{ ...FILM_TO_READ, why: 'ti piace il cinema' }],
            earlier: ['2027-01-03', '2027-01-01'],
          },
          savedStories: [BOOK_TO_READ.id, FILM_TO_READ.id],
          assistant: true,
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
          stations: 12,
          hours: [{ from: '2027-01-03T23:00:00.000Z', condition: 'rain', ...MEASURES }],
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
          winds: [{ from: '2027-01-04T13:00:00.000Z', to: '2027-01-04T17:00:00.000Z' }],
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
                departure: { at: '2027-01-04T08:00:00.000Z', minutes: 18 },
              },
              {
                id: 'calendar/Cena',
                title: 'Cena',
                allDay: false,
                start: '2027-01-04T19:00:00.000Z',
                end: '2027-01-04T20:00:00.000Z',
              },
            ],
          },
        ],
        deadlines: [
          { id: 1, title: 'Pagare il bollo', day: '2027-01-04', note: 'Alle poste', done: false },
          { id: 2, title: 'Pagare il bollo', day: '2027-01-04', done: true },
        ],
        parcels: [
          {
            id: 1,
            title: 'Lampada',
            step: 'ready',
            where: 'Edicola di Via del Porto 3',
            keptUntil: '2027-01-08',
            courier: 'Corriere Lento',
            code: 'LAMP123',
            note: 'Codice 4321',
            arrived: false,
          },
          {
            id: 2,
            title: 'Scarponi',
            step: 'sent',
            day: '2027-01-05',
            from: '10:00',
            to: '13:00',
            arrived: true,
          },
        ],
        trips: [
          {
            id: 1,
            name: 'Giro dell’isola',
            place: ISLAND,
            firstDay: '2027-02-06',
            lastDay: '2027-02-11',
            note: 'Prenotazione ABC123',
            stays: [INN],
            weather: { readAt: '2027-01-04T08:00:00.000Z', hours: [], days: [], winds: [], headlines: [] },
          },
          {
            id: 2,
            name: 'Giro dell’isola',
            place: ISLAND,
            firstDay: '2027-02-06',
            lastDay: '2027-02-11',
            stays: [{ name: 'Rifugio', from: '2027-02-09', to: '2027-02-11' }],
          },
        ],
        house: {
          address: 'https://uptime.test/status/casa',
          readAt: '2027-01-04T05:59:00.000Z',
          groups: [
            { name: 'Foto', services: [{ name: 'Album', state: 'down', since: '2027-01-04T04:00:00.000Z' }] },
            {
              name: 'Musica',
              services: [
                { name: 'Radio', state: 'up' },
                { name: 'Dischi', state: 'maintenance' },
              ],
            },
          ],
        },
        news: {
          day: '2027-01-04',
          gatheredAt: '2027-01-04T05:00:00.000Z',
          stories: [
            {
              id: FILM_TO_READ.id,
              topic: 'Cinema',
              site: 'cinema.example',
              title: 'Torna in sala “Il faro” & altri restauri',
              link: 'https://www.cinema.example/il-faro/?p=7',
              publishedAt: '2027-01-04T05:30:00.000Z',
              summary: 'Il film del 1962 torna restaurato. Da giovedì, in 40 sale…',
              why: 'ti piace il cinema',
            },
          ],
          earlier: ['2027-01-03', '2027-01-01'],
        },
        savedStories: [BOOK_TO_READ.id, FILM_TO_READ.id],
        assistant: true,
      });
    });
  });

  describe('When something is not known', () => {
    it('Then it is left out: no field is null, and none is a zero in its place', async () => {
      expect.assertions(1);
      const { summary: _summary, why: _why, ...book } = BOOK_TO_READ;
      const hours = hoursOf([['cloud', 1]], NO_MEASURES).slice(0, 1);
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
          news: { day: null, gatheredAt: null, stories: [{ ...book, summary: null, why: null }], earlier: [] },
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
          winds: [],
          headlines: [],
        },
        calendars: [{}],
        days: [],
        deadlines: [],
        parcels: [],
        trips: [],
        news: { stories: [book], earlier: [] },
        savedStories: [],
        assistant: false,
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
