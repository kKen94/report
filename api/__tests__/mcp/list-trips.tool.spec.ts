import { describe, expect, it, vi } from 'vitest';
import { ListTripsTool } from '@mcp';
import { tripService } from '@services';
import { ISLAND } from '../mocks/place.mock.ts';
import { HUT, INN, NEW_TRIP } from '../mocks/trip.mock.ts';

// The service is replaced here, at the tool's edge.
describe('Given the list_trips tool', () => {
  it('Then the assistant reads each with the days of the week and the nights, and without what is empty', async () => {
    expect.assertions(1);
    vi.spyOn(tripService, 'list').mockResolvedValue([
      { id: 1, ...NEW_TRIP },
      { id: 2, ...NEW_TRIP, place: { ...ISLAND, area: null }, note: null, stays: [] },
    ]);

    const list = await new ListTripsTool().run();
    const days = { firstDay: '2027-02-06', firstWeekday: 'sabato', lastDay: '2027-02-11', lastWeekday: 'giovedì' };

    // As it goes on the wire, where a field with nothing in it is left out.
    expect(JSON.parse(JSON.stringify(list))).toStrictEqual({
      trips: [
        {
          id: 1,
          name: 'Giro dell’isola',
          place: 'Isola, Arcipelago',
          ...days,
          note: 'Prenotazione ABC123',
          stays: [
            { ...INN, nights: 3 },
            { name: HUT.name, from: HUT.from, to: HUT.to, nights: 2 },
          ],
        },
        { id: 2, name: 'Giro dell’isola', place: 'Isola', ...days, stays: [] },
      ],
    });
  });

  it('Then its definition says that it only reads', () => {
    expect.assertions(1);

    expect(new ListTripsTool().annotations).toEqual({
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    });
  });
});
