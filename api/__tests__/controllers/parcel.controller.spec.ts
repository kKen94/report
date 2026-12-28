import type { Server } from 'node:http';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '@app';
import { NotFoundError } from '@models';
import { parcelService } from '@services';
import { closeServer, listenOnLoopback } from '../support/loopback-server.ts';
import { sampleParcel } from '../support/sample-report.ts';
import { at } from '../support/sample-weather.ts';

// Through the real Koa app, on a real port: what matters here is how a path and a body become what the service is asked.
describe('Given PATCH /api/parcels/:id', () => {
  let server: Server;

  beforeAll(async () => {
    server = await listenOnLoopback(createApp());
  });

  afterAll(async () => {
    await closeServer(server);
  });

  beforeEach(() => {
    vi.spyOn(parcelService, 'setArrived').mockResolvedValue(sampleParcel());
    vi.spyOn(parcelService, 'list').mockResolvedValue([sampleParcel({ arrivedAt: at(9) })]);
  });

  it.each([true, false])('Then the parcel is said to have arrived, or not: %s', async arrived => {
    expect.assertions(3);

    const response = await request(server).patch('/api/parcels/1').send({ arrived });

    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual({ parcels: [{ id: 1, title: 'Scarponi', step: 'sent', arrived: true }] });
    expect(parcelService.setArrived).toHaveBeenCalledExactlyOnceWith(1, arrived);
  });

  it.each([
    ['no body', '1', undefined],
    ['an arrived that is not a yes or a no', '1', { arrived: 'true' }],
    ['a field that does not exist', '1', { arrived: true, title: 'Altro' }],
    ['an id that is not a number', 'first', { arrived: true }],
  ])('Then %s is a 400, and nothing changes', async (_case, id, body) => {
    expect.assertions(2);

    const response = await request(server).patch(`/api/parcels/${id}`).send(body);

    expect(response.status).toBe(400);
    expect(parcelService.setArrived).not.toHaveBeenCalled();
  });

  it('Then one that is not there is a 404', async () => {
    expect.assertions(2);
    vi.mocked(parcelService.setArrived).mockRejectedValue(new NotFoundError('There is no parcel with the id 9'));

    const response = await request(server).patch('/api/parcels/9').send({ arrived: true });

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({ message: 'There is no parcel with the id 9' });
  });
});
