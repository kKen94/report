import { describe, expect, it, vi } from 'vitest';
import { AddDeadlineTool } from '@mcp';
import { deadlineService } from '@services';
import { sampleDeadline } from '../support/sample-report.ts';

// The service is replaced here, at the tool's edge.
describe('Given the add_deadline tool', () => {
  it.each([
    [undefined, null],
    ['Alle poste', 'Alle poste'],
  ])(
    'Then it is written, with the note %j or without, and the assistant reads it with its day of the week',
    async (note, written) => {
      expect.assertions(2);
      const add = vi.spyOn(deadlineService, 'add').mockResolvedValue(sampleDeadline({ note: written }));

      await expect(new AddDeadlineTool().run({ title: 'Pagare il bollo', day: '2027-01-04', note })).resolves.toEqual({
        id: 1,
        title: 'Pagare il bollo',
        day: '2027-01-04',
        weekday: 'lunedì',
        note,
        done: false,
      });
      expect(add).toHaveBeenCalledExactlyOnceWith({ title: 'Pagare il bollo', day: '2027-01-04', note: written });
    },
  );

  it('Then its definition says that it writes, and that a second time changes nothing', () => {
    expect.assertions(1);

    expect(new AddDeadlineTool().annotations).toEqual({
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    });
  });
});
