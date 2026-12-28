import type { Server } from 'node:http';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '@app';
import { openMeteoIntegration } from '@integrations';
import { ServiceUnavailableError } from '@models';
import { placeService, reportService } from '@services';
import { POSITION, TOWN } from '../mocks/place.mock.ts';
import { closeServer, listenOnLoopback } from '../support/loopback-server.ts';
import { sampleReport } from '../support/sample-report.ts';

// Through the real Koa app, on a real port: what matters here is how a name and a body become what the service is asked.
describe('Given the routes of the places', () => {
  let server: Server;

  beforeAll(async () => {
    server = await listenOnLoopback(createApp());
  });

  afterAll(async () => {
    await closeServer(server);
  });

  describe('When GET /api/places', () => {
    it('Then it answers with the places of that name', async () => {
      expect.assertions(3);
      const search = vi.spyOn(openMeteoIntegration, 'search').mockResolvedValue([TOWN, { ...TOWN, id: 2, area: null }]);

      const response = await request(server).get('/api/places').query({ name: 'Borgo San Donnino & co' });

      expect(response.status).toBe(200);
      expect(response.body).toStrictEqual({
        places: [TOWN, { id: 2, name: 'Borgo', latitude: 43.8, longitude: 11.25, timeZone: 'Europe/Rome' }],
      });
      expect(search).toHaveBeenCalledExactlyOnceWith('Borgo San Donnino & co');
    });

    it.each([
      ['no name', {}],
      ['a name of one letter', { name: 'B' }],
      ['a name too long', { name: 'B'.repeat(101) }],
      ['two names', { name: ['Borgo', 'Città'] }],
      ['a field that does not exist', { name: 'Borgo', country: 'IT' }],
    ])('Then %s is a 400, and nobody is asked', async (_case, query) => {
      expect.assertions(3);
      const search = vi.spyOn(openMeteoIntegration, 'search');

      const response = await request(server).get('/api/places').query(query);

      expect(response.status).toBe(400);
      expect(response.body).toMatchObject({ code: 400, name: 'BadRequestError' });
      expect(search).not.toHaveBeenCalled();
    });

    it('Then when the search does not answer it is a 503', async () => {
      expect.assertions(2);
      vi.spyOn(openMeteoIntegration, 'search').mockRejectedValue(
        new ServiceUnavailableError('Open-Meteo does not answer (TimeoutError)'),
      );

      const response = await request(server).get('/api/places').query({ name: 'Borgo' });

      expect(response.status).toBe(503);
      expect(response.body).toMatchObject({ name: 'ServiceUnavailableError' });
    });
  });

  describe('When PUT /api/places/current', () => {
    beforeEach(() => {
      vi.spyOn(placeService, 'choose').mockResolvedValue();
      vi.spyOn(reportService, 'write').mockResolvedValue(sampleReport());
    });

    it.each([
      ['with its area', TOWN, TOWN],
      ['without one', { ...TOWN, area: undefined }, { ...TOWN, area: null }],
    ])('Then the place %s is chosen, and the answer is the report for it', async (_case, body, chosen) => {
      expect.assertions(4);

      const response = await request(server).put('/api/places/current').send(body);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ place: TOWN, writtenAt: '2027-01-04T06:00:00.000Z' });
      expect(placeService.choose).toHaveBeenCalledExactlyOnceWith(chosen);
      expect(vi.mocked(placeService.choose).mock.invocationCallOrder[0]).toBeLessThan(
        vi.mocked(reportService.write).mock.invocationCallOrder[0] ?? 0,
      );
    });

    it.each([
      ['no body', undefined],
      ['a zone that does not exist', { ...TOWN, timeZone: 'Europe/Borgo' }],
      ['a point off the map', { ...TOWN, latitude: 91 }],
      ['a number written as a text', { ...TOWN, longitude: '11.25' }],
      ['a part of an id', { ...TOWN, id: 1.5 }],
      ['a blank name', { ...TOWN, name: '' }],
      ['a field that does not exist', { ...TOWN, population: 12 }],
    ])('Then %s is a 400, and nothing changes', async (_case, body) => {
      expect.assertions(2);

      const response = await request(server).put('/api/places/current').send(body);

      expect(response.status).toBe(400);
      expect(placeService.choose).not.toHaveBeenCalled();
    });
  });

  describe('When PUT /api/places/here', () => {
    it('Then the report goes to that point, and is the answer', async () => {
      expect.assertions(4);
      const follow = vi.spyOn(placeService, 'follow').mockResolvedValue();
      const write = vi.spyOn(reportService, 'write').mockResolvedValue(sampleReport());

      const response = await request(server).put('/api/places/here').send(POSITION);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ place: TOWN, writtenAt: '2027-01-04T06:00:00.000Z' });
      expect(follow).toHaveBeenCalledExactlyOnceWith(POSITION);
      expect(follow.mock.invocationCallOrder[0]).toBeLessThan(write.mock.invocationCallOrder[0] ?? 0);
    });

    it.each([
      ['no body', undefined],
      ['half a point', { latitude: 43.8 }],
      ['a point off the map', { latitude: 43.8, longitude: 181 }],
      ['a number written as a text', { latitude: '43.8', longitude: 11.25 }],
      ['a field that does not exist', { ...POSITION, accuracy: 35 }],
    ])('Then %s is a 400, and nothing changes', async (_case, body) => {
      expect.assertions(2);
      const follow = vi.spyOn(placeService, 'follow');

      const response = await request(server).put('/api/places/here').send(body);

      expect(response.status).toBe(400);
      expect(follow).not.toHaveBeenCalled();
    });

    it('Then it is a 503 when nobody says which hour it is there', async () => {
      expect.assertions(2);
      vi.spyOn(placeService, 'follow').mockRejectedValue(
        new ServiceUnavailableError('Open-Meteo does not answer (TimeoutError)'),
      );

      const response = await request(server).put('/api/places/here').send(POSITION);

      expect(response.status).toBe(503);
      expect(response.body).toMatchObject({ name: 'ServiceUnavailableError' });
    });
  });
});
