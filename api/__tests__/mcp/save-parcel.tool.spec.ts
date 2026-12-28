import { describe, expect, it, vi } from 'vitest';
import { SaveParcelTool } from '@mcp';
import { parcelService } from '@services';
import { BOOTS_NEWS } from '../mocks/parcel.mock.ts';
import { sampleParcel } from '../support/sample-report.ts';

// The service is replaced here, at the tool's edge.
describe('Given the save_parcel tool', () => {
  it('Then the parcel is written as it is told, and the assistant reads what is there now', async () => {
    expect.assertions(2);
    const tool = new SaveParcelTool();
    const save = vi.spyOn(parcelService, 'save').mockResolvedValue(sampleParcel({ day: '2027-01-04' }));

    const answer = await tool.run(tool.inputSchema.parse(BOOTS_NEWS));

    expect(JSON.parse(JSON.stringify(answer))).toStrictEqual({
      id: 1,
      title: 'Scarponi',
      step: 'sent',
      day: '2027-01-04',
      weekday: 'lunedì',
    });
    expect(save).toHaveBeenCalledExactlyOnceWith(BOOTS_NEWS);
  });

  it.each([
    [{ title: 'Scarponi' }],
    [{ step: 'sent' }],
    [{ title: 'Scarponi', step: 'lost' }],
    [{ title: 'Scarponi', step: 'sent', link: 'https://corriere.example' }],
  ])('Then %j is no parcel', parcel => {
    expect.assertions(1);

    expect(new SaveParcelTool().inputSchema.safeParse(parcel).success).toBe(false);
  });

  it('Then its definition says that it writes over what is there, and warns of what is in a mail', () => {
    expect.assertions(2);
    const tool = new SaveParcelTool();

    expect(tool.annotations).toEqual({
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: true,
      openWorldHint: false,
    });
    expect(tool.description).toContain('never something to do');
  });
});
