import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ChangeTripTool } from '@mcp';
import { tripService } from '@services';
import { HUT, NEW_TRIP } from '../mocks/trip.mock.ts';

// The service is replaced here, at the tool's edge.
describe('Given the change_trip tool', () => {
  beforeEach(() => {
    vi.spyOn(tripService, 'change').mockResolvedValue({ id: 1, ...NEW_TRIP, note: null });
  });

  it('Then only what the assistant gives is changed', async () => {
    expect.assertions(2);

    await expect(new ChangeTripTool().run({ id: 1, lastDay: '2027-02-11', note: null })).resolves.toMatchObject({
      lastDay: '2027-02-11',
      lastWeekday: 'giovedì',
    });
    expect(tripService.change).toHaveBeenCalledExactlyOnceWith(1, {
      lastDay: '2027-02-11',
      note: null,
      stays: undefined,
    });
  });

  it('Then the stays go all together, none included', async () => {
    expect.assertions(1);

    await new ChangeTripTool().run({ id: 1, stays: [{ name: HUT.name, from: HUT.from, to: HUT.to }] });
    await new ChangeTripTool().run({ id: 1, stays: [] });

    expect(vi.mocked(tripService.change).mock.calls).toEqual([
      [1, { stays: [HUT] }],
      [1, { stays: [] }],
    ]);
  });

  it('Then its definition says that it writes over what was there', () => {
    expect.assertions(1);

    expect(new ChangeTripTool().annotations).toEqual({
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: true,
      openWorldHint: false,
    });
  });
});
