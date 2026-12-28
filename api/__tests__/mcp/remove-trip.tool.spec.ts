import { describe, expect, it, vi } from 'vitest';
import { RemoveTripTool } from '@mcp';
import { tripService } from '@services';
import { NEW_TRIP } from '../mocks/trip.mock.ts';

// The service is replaced here, at the tool's edge.
describe('Given the remove_trip tool', () => {
  it('Then the trip is taken out, and the assistant reads the one that was there', async () => {
    expect.assertions(2);
    const remove = vi.spyOn(tripService, 'remove').mockResolvedValue({ id: 1, ...NEW_TRIP });

    await expect(new RemoveTripTool().run({ id: 1 })).resolves.toMatchObject({ id: 1, name: 'Giro dell’isola' });
    expect(remove).toHaveBeenCalledExactlyOnceWith(1);
  });

  it('Then its definition says that it takes something away', () => {
    expect.assertions(1);

    expect(new RemoveTripTool().annotations).toEqual({
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: true,
      openWorldHint: false,
    });
  });
});
