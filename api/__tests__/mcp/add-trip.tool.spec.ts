import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AddTripTool } from '@mcp';
import { tripService } from '@services';
import { HUT, INN, NEW_TRIP, TRIP_DRAFT } from '../mocks/trip.mock.ts';

// The service is replaced here, at the tool's edge.
describe('Given the add_trip tool', () => {
  beforeEach(() => {
    vi.spyOn(tripService, 'add').mockResolvedValue({ id: 1, ...NEW_TRIP });
  });

  it('Then a trip of which all is known is written, and the assistant reads what to tell the person', async () => {
    expect.assertions(2);
    const stays = [
      { ...INN, where: 'Via del Porto 3', cancelBy: '2027-02-01', note: 'Chiavi al bar' },
      { name: HUT.name, from: HUT.from, to: HUT.to },
    ];

    await expect(new AddTripTool().run({ ...TRIP_DRAFT, note: 'Prenotazione ABC123', stays })).resolves.toMatchObject({
      id: 1,
      place: 'Isola, Arcipelago',
      firstWeekday: 'sabato',
      stays: [{ nights: 3 }, {}],
    });
    expect(tripService.add).toHaveBeenCalledExactlyOnceWith(TRIP_DRAFT);
  });

  it('Then one of which only the days are known is written too', async () => {
    expect.assertions(1);
    const { name, placeId, firstDay, lastDay } = TRIP_DRAFT;

    await new AddTripTool().run({ name, placeId, firstDay, lastDay });

    expect(tripService.add).toHaveBeenCalledExactlyOnceWith({ ...TRIP_DRAFT, note: null, stays: [] });
  });

  it('Then a field it does not know is refused, inside a stay too', () => {
    expect.assertions(2);
    const { inputSchema } = new AddTripTool();
    const { name, placeId, firstDay, lastDay } = TRIP_DRAFT;
    const stay = { name: HUT.name, from: HUT.from, to: HUT.to, price: 80 };

    expect(inputSchema.safeParse({ name, placeId, firstDay, lastDay, price: 80 }).success).toBe(false);
    expect(inputSchema.safeParse({ name, placeId, firstDay, lastDay, stays: [stay] }).success).toBe(false);
  });

  it('Then its definition says that it writes, also over what a trip had before', () => {
    expect.assertions(1);

    expect(new AddTripTool().annotations).toEqual({
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: true,
      openWorldHint: false,
    });
  });
});
