import type { Server } from 'node:http';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { generateVAPIDKeys } from 'web-push';
import { createApp } from '@app';
import { noticeService } from '@services';
import { closeServer, listenOnLoopback } from '../support/loopback-server.ts';

const PHONE = {
  endpoint: 'https://web.push.apple.com/phone',
  // A browser's key has the shape of the api's: 65 bytes in base64url.
  p256dh: generateVAPIDKeys().publicKey,
  auth: 'c2l4dGVlbi1ieXRlcy1vaw',
};

// Through the real Koa app, on a real port: what matters here is how a body becomes what the service is asked.
describe('Given the routes of the morning notice', () => {
  let server: Server;

  beforeAll(async () => {
    server = await listenOnLoopback(createApp());
  });

  afterAll(async () => {
    await closeServer(server);
  });

  beforeEach(() => {
    vi.spyOn(noticeService, 'publicKey').mockResolvedValue('public');
    vi.spyOn(noticeService, 'subscribe').mockResolvedValue();
    vi.spyOn(noticeService, 'unsubscribe').mockResolvedValue();
  });

  it('Then GET /api/notices/key answers with the public key', async () => {
    expect.assertions(2);

    const response = await request(server).get('/api/notices/key');

    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual({ publicKey: 'public' });
  });

  describe('When PUT /api/notices', () => {
    it('Then the browser is kept, with its time, and there is nothing to answer', async () => {
      expect.assertions(3);

      const response = await request(server)
        .put('/api/notices')
        .send({ ...PHONE, time: '07:30' });

      expect(response.status).toBe(204);
      expect(response.text).toBe('');
      expect(noticeService.subscribe).toHaveBeenCalledExactlyOnceWith(PHONE, '07:30');
    });

    it.each([
      ['no body', undefined],
      ['no time', PHONE],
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
