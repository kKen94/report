import type { Server } from 'node:http';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '@app';
import { noticeService } from '@services';
import { PHONE } from '../mocks/notice.mock.ts';
import { closeServer, listenOnLoopback } from '../support/loopback-server.ts';

// Through the real Koa app, on a real port: what matters here is how a body becomes what the service is asked.
describe('Given the routes of the notices', () => {
  let server: Server;

  beforeAll(async () => {
    server = await listenOnLoopback(createApp());
  });

  afterAll(async () => {
    await closeServer(server);
  });

  beforeEach(() => {
    vi.spyOn(noticeService, 'offer').mockResolvedValue({ publicKey: 'public', departures: true });
    vi.spyOn(noticeService, 'subscribe').mockResolvedValue();
    vi.spyOn(noticeService, 'unsubscribe').mockResolvedValue();
  });

  it('Then GET /api/notices/key answers with the public key, and with what there is to ask for', async () => {
    expect.assertions(2);

    const response = await request(server).get('/api/notices/key');

    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual({ publicKey: 'public', departures: true });
  });

  describe('When PUT /api/notices', () => {
    it.each([
      ['the time of the morning one', { time: '07:30' }, { time: '07:30', departures: false }],
      ['the one of when to leave', { departures: true }, { time: null, departures: true }],
      ['both', { time: '07:30', departures: true }, { time: '07:30', departures: true }],
    ])('Then with %s the browser is kept, and there is nothing to answer', async (_case, body, wishes) => {
      expect.assertions(3);

      const response = await request(server)
        .put('/api/notices')
        .send({ ...PHONE, ...body });

      expect(response.status).toBe(204);
      expect(response.text).toBe('');
      expect(noticeService.subscribe).toHaveBeenCalledExactlyOnceWith(PHONE, wishes);
    });

    it.each([
      ['no body', undefined],
      ['a wish that is not a yes or a no', { ...PHONE, departures: 'sì' }],
      ['a time that does not exist', { ...PHONE, time: '24:00' }],
      ['a time without its zero', { ...PHONE, time: '7:30' }],
      ['an address without encryption', { ...PHONE, endpoint: 'http://web.push.apple.com/x', time: '07:30' }],
      ['a key that is not one', { ...PHONE, p256dh: 'key', time: '07:30' }],
      ['a secret that is not one', { ...PHONE, auth: 'secret', time: '07:30' }],
      ['a field that does not exist', { ...PHONE, time: '07:30', name: 'Telefono' }],
    ])('Then %s is a 400, and nothing is kept', async (_case, body) => {
      expect.assertions(2);

      const response = await request(server).put('/api/notices').send(body);

      expect(response.status).toBe(400);
      expect(noticeService.subscribe).not.toHaveBeenCalled();
    });
  });

  describe('When POST /api/notices/stop', () => {
    it('Then the browser is forgotten', async () => {
      expect.assertions(2);

      const response = await request(server).post('/api/notices/stop').send({ endpoint: PHONE.endpoint });

      expect(response.status).toBe(204);
      expect(noticeService.unsubscribe).toHaveBeenCalledExactlyOnceWith(PHONE.endpoint);
    });

    it('Then no address is a 400', async () => {
      expect.assertions(2);

      const response = await request(server).post('/api/notices/stop').send({});

      expect(response.status).toBe(400);
      expect(noticeService.unsubscribe).not.toHaveBeenCalled();
    });
  });
});
