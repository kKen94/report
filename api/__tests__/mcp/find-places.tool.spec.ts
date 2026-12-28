import { describe, expect, it, vi } from 'vitest';
import { FindPlacesTool } from '@mcp';
import { placeService } from '@services';
import { ISLAND, TOWN } from '../mocks/place.mock.ts';

// The service is replaced here, at the tool's edge.
describe('Given the find_places tool', () => {
  it('Then the assistant reads what tells a place from another, and not where it is on the map', async () => {
    expect.assertions(2);
    const search = vi.spyOn(placeService, 'search').mockResolvedValue([ISLAND, { ...TOWN, area: null }]);

    const found = await new FindPlacesTool().run({ name: 'Isola' });

    // As it goes on the wire, where a field with nothing in it is left out.
    expect(JSON.parse(JSON.stringify(found))).toStrictEqual({
      places: [
        { id: 3, name: 'Isola', area: 'Arcipelago', timeZone: 'Atlantic/Azores' },
        { id: 1, name: 'Borgo', timeZone: 'Europe/Rome' },
      ],
    });
    expect(search).toHaveBeenCalledExactlyOnceWith('Isola');
  });

  it.each([
    [' I ', false],
    ['Io', true],
    ['a'.repeat(100), true],
    ['a'.repeat(101), false],
  ])('Then whether %j is a name to look for is %j, spaces apart', (name, isOne) => {
    expect.assertions(1);

    expect(new FindPlacesTool().inputSchema.safeParse({ name }).success).toBe(isOne);
  });

  it('Then the spaces around a name are not looked for', () => {
    expect.assertions(1);

    expect(new FindPlacesTool().inputSchema.parse({ name: ' Isola ' })).toEqual({ name: 'Isola' });
  });

  it('Then its definition says that it only reads, from outside the service', () => {
    expect.assertions(1);

    expect(new FindPlacesTool().annotations).toEqual({
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    });
  });
});
