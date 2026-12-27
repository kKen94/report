import type { Server } from 'node:http';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '@app';
import { NotFoundError } from '@models';
import { deadlineService } from '@services';
import { closeServer, listenOnLoopback } from '../support/loopback-server.ts';
import { sampleDeadline } from '../support/sample-report.ts';

// Through the real Koa app, on a real port: what matters here is how a path and a body become what the service is asked.
describe('Given PATCH /api/deadlines/:id', () => {
  let server: Server;

  beforeAll(async () => {
    server = await listenOnLoopback(createApp());
  });

  afterAll(async () => {
    await closeServer(server);
  });

  beforeEach(() => {
    vi.spyOn(deadlineService, 'setDone').mockResolvedValue(sampleDeadline());
    vi.spyOn(deadlineService, 'list').mockResolvedValue([sampleDeadline({ note: 'Alle poste' })]);
  });

  it.each([true, false])('Then the deadline is said to be done, or not: %s', async done => {
    expect.assertions(3);

    const response = await request(server).patch('/api/deadlines/1').send({ done });

    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual({
      deadlines: [{ id: 1, title: 'Pagare il bollo', day: '2027-01-04', note: 'Alle poste', done: false }],
    });
    expect(deadlineService.setDone).toHaveBeenCalledExactlyOnceWith(1, done);
  });

  it.each([
    ['no body', '1', undefined],
    ['a done that is not a yes or a no', '1', { done: 'true' }],
    ['a field that does not exist', '1', { done: true, title: 'Altro' }],
    ['an id that is not a number', 'first', { done: true }],
  ])('Then %s is a 400, and nothing changes', async (_case, id, body) => {
    expect.assertions(2);

    const response = await request(server).patch(`/api/deadlines/${id}`).send(body);

    expect(response.status).toBe(400);
    expect(deadlineService.setDone).not.toHaveBeenCalled();
  });

  it('Then one that is not there is a 404', async () => {
    expect.assertions(2);
    vi.mocked(deadlineService.setDone).mockRejectedValue(new NotFoundError('There is no deadline with the id 9'));

    const response = await request(server).patch('/api/deadlines/9').send({ done: true });

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({ message: 'There is no deadline with the id 9' });
  });
});
