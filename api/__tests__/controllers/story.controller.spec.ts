import type { Server } from 'node:http';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '@app';
import { NotFoundError } from '@models';
import { savedStoryService } from '@services';
import { BOOK_TO_READ, FILM_TO_READ } from '../mocks/news.mock.ts';
import { closeServer, listenOnLoopback } from '../support/loopback-server.ts';

// Through the real Koa app, on a real port: what matters here is how a path and a body become what the service is asked.
describe('Given the routes of the saved stories', () => {
  let server: Server;

  beforeAll(async () => {
    server = await listenOnLoopback(createApp());
  });

  afterAll(async () => {
    await closeServer(server);
  });

  beforeEach(() => {
    vi.spyOn(savedStoryService, 'setSaved').mockResolvedValue();
    vi.spyOn(savedStoryService, 'list').mockResolvedValue([BOOK_TO_READ, FILM_TO_READ]);
  });

  it('Then GET /api/stories/saved gives them whole, without what nobody has said', async () => {
    expect.assertions(2);
    const { why: _why, ...film } = FILM_TO_READ;

    const response = await request(server).get('/api/stories/saved');

    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual({ stories: [BOOK_TO_READ, film] });
  });

  it.each([true, false])('Then PATCH /api/stories/:id says that one is saved, or not: %s', async saved => {
    expect.assertions(3);

    const response = await request(server).patch(`/api/stories/${FILM_TO_READ.id}`).send({ saved });

    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual({ savedStories: [BOOK_TO_READ.id, FILM_TO_READ.id] });
    expect(savedStoryService.setSaved).toHaveBeenCalledExactlyOnceWith(FILM_TO_READ.id, saved);
  });

  it.each([
    ['no body', undefined],
    ['a saved that is not a yes or a no', { saved: 'true' }],
    ['a field that does not exist', { saved: true, title: 'Altro' }],
  ])('Then %s is a 400, and nothing changes', async (_case, body) => {
    expect.assertions(2);

    const response = await request(server).patch(`/api/stories/${FILM_TO_READ.id}`).send(body);

    expect(response.status).toBe(400);
    expect(savedStoryService.setSaved).not.toHaveBeenCalled();
  });

  it('Then one that is not there is a 404', async () => {
    expect.assertions(2);
    vi.mocked(savedStoryService.setSaved).mockRejectedValue(new NotFoundError('There is no story with the id nessuna'));

    const response = await request(server).patch('/api/stories/nessuna').send({ saved: true });

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({ message: 'There is no story with the id nessuna' });
  });
});
