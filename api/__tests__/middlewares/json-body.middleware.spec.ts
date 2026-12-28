import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '@app';
import { noticeService } from '@services';
import { closeServer, listenOnLoopback } from '../support/loopback-server.ts';

// Through the real Koa app: what matters is that no route reads what a page of another site can have the browser send
// without asking, which is a body of one of three kinds (the CORS-safelisted ones), or one that names no kind.
describe('Given a route that writes', () => {
  let server: Server;

  beforeAll(async () => {
    server = await listenOnLoopback(createApp());
  });

  afterAll(async () => {
    await closeServer(server);
  });

  beforeEach(() => {
    vi.spyOn(noticeService, 'unsubscribe').mockResolvedValue();
    vi.spyOn(noticeService, 'offer').mockResolvedValue({ publicKey: 'public', departures: false });
  });

  describe('When the body is of a kind another site can send', () => {
    it.each([
      ['application/x-www-form-urlencoded', 'endpoint=https://push.test'],
      ['text/plain', '{"endpoint":"https://push.test"}'],
      ['text/plain;charset=UTF-8', '{"endpoint":"https://push.test"}'],
      [
        'multipart/form-data; boundary=x',
        '--x\r\nContent-Disposition: form-data; name="endpoint"\r\n\r\nhttps://push.test\r\n--x--\r\n',
      ],
    ])('Then %s is a 415 with the error body, and nothing is written', async (type, body) => {
      expect.assertions(3);

      const response = await request(server).post('/api/notices/stop').set('Content-Type', type).send(body);

      expect(response.status).toBe(415);
      expect(response.body).toEqual({
        code: 415,
        name: 'UnsupportedMediaTypeError',
        message: 'The body of a request is JSON, with Content-Type: application/json',
      });
      expect(noticeService.unsubscribe).not.toHaveBeenCalled();
    });

    it('Then one that names no kind is not read: the route finds no address in it', async () => {
      expect.assertions(3);

      const { port } = server.address() as AddressInfo;
      const response = await fetch(`http://127.0.0.1:${port}/api/notices/stop`, {
        method: 'POST',
        body: new Blob(['{"endpoint":"https://push.test"}']),
      });

      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toMatchObject({
        errors: { validations: { endpoint: expect.arrayContaining(['endpoint must be a string']) as unknown } },
      });
      expect(noticeService.unsubscribe).not.toHaveBeenCalled();
    });
  });

  describe('When the body is JSON', () => {
    it.each(['application/json', 'application/json; charset=utf-8'])('Then %s is read', async type => {
      expect.assertions(2);

      const response = await request(server)
        .post('/api/notices/stop')
        .set('Content-Type', type)
        .send('{"endpoint":"https://push.test"}');

      expect(response.status).toBe(204);
      expect(noticeService.unsubscribe).toHaveBeenCalledOnce();
    });
  });

  describe('When there is no body', () => {
    it.each([
      ['nothing said about it', {}],
      ['a length of 0', { 'Content-Length': '0' }],
      ['a body of no length, in chunks', { 'Transfer-Encoding': 'chunked' }],
    ])('Then with %s the request goes on to its route', async (_case, headers) => {
      expect.assertions(2);

      const response = await request(server).get('/api/notices/key').set(headers);

      expect(response.status).toBe(200);
      expect(noticeService.offer).toHaveBeenCalledOnce();
    });
  });
});
