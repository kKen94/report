import { describe, expect, it, vi } from 'vitest';
import { ListParcelsTool } from '@mcp';
import { parcelService } from '@services';
import { LAMP } from '../mocks/parcel.mock.ts';
import { sampleParcel } from '../support/sample-report.ts';
import { at } from '../support/sample-weather.ts';

// The service is replaced here, at the tool's edge.
describe('Given the list_parcels tool', () => {
  it('Then the assistant reads each with its day of the week, whether it has arrived, and without what is empty', async () => {
    expect.assertions(1);
    const { arrivedAt: _arrivedAt, day: _day, from: _from, to: _to, ...lamp } = LAMP;
    vi.spyOn(parcelService, 'listAll').mockResolvedValue([
      sampleParcel({ day: '2027-01-05', from: '10:00', to: '13:00' }),
      { id: 2, ...LAMP },
      sampleParcel({ id: 3, arrivedAt: at(9) }),
    ]);

    // As it goes on the wire, where a field with nothing in it is left out.
    expect(JSON.parse(JSON.stringify(await new ListParcelsTool().run()))).toStrictEqual({
      parcels: [
        { id: 1, title: 'Scarponi', step: 'sent', day: '2027-01-05', weekday: 'martedì', from: '10:00', to: '13:00' },
        { id: 2, ...lamp },
        { id: 3, title: 'Scarponi', step: 'arrived' },
      ],
    });
  });

  it('Then its definition says that it only reads', () => {
    expect.assertions(1);

    expect(new ListParcelsTool().annotations).toEqual({
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    });
  });
});
