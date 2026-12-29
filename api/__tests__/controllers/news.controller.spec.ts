import type { Server } from 'node:http';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createApp } from '@app';
import { NotFoundError } from '@models';
import { newsService } from '@services';
import { BOOK_TO_READ, FILM_TO_READ } from '../mocks/news.mock.ts';
import { closeServer, listenOnLoopback } from '../support/loopback-server.ts';

// Through the real Koa app, on a real port: what matters here is how a path becomes what the service is asked.
describe('Given GET /api/news/:day', () => {
  let server: Server;

  beforeAll(async () => {
    server = await listenOnLoopback(createApp());
  });

  afterAll(async () => {
    await closeServer(server);
  });

  it('Then it gives the stories there were to read, without what nobody has said', async () => {
    expect.assertions(3);
    vi.spyOn(newsService, 'on').mockResolvedValue([BOOK_TO_READ, FILM_TO_READ]);
    const { why: _why, ...film } = FILM_TO_READ;

    const response = await request(server).get('/api/news/2027-01-03');

    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual({ stories: [BOOK_TO_READ, film] });
    expect(newsService.on).toHaveBeenCalledExactlyOnceWith('2027-01-03');
  });

  it('Then a day without any is a 404', async () => {
    expect.assertions(2);
    vi.spyOn(newsService, 'on').mockRejectedValue(new NotFoundError('There are no news of ieri'));

    const response = await request(server).get('/api/news/ieri');

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({ message: 'There are no news of ieri' });
  });
});
