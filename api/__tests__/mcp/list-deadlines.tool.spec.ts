import { describe, expect, it, vi } from 'vitest';
import { ListDeadlinesTool } from '@mcp';
import { deadlineService } from '@services';
import { sampleDeadline } from '../support/sample-report.ts';
import { at } from '../support/sample-weather.ts';

// The service is replaced here, at the tool's edge.
describe('Given the list_deadlines tool', () => {
  it('Then the assistant reads each with its day of the week, and without what is empty', async () => {
    expect.assertions(1);
    vi.spyOn(deadlineService, 'list').mockResolvedValue([
      sampleDeadline({ note: 'Alle poste' }),
      sampleDeadline({ id: 2, day: '2027-01-09', doneAt: at(9) }),
    ]);

    const list = await new ListDeadlinesTool().run();

    // As it goes on the wire, where a field with nothing in it is left out.
    expect(JSON.parse(JSON.stringify(list))).toStrictEqual({
      deadlines: [
        { id: 1, title: 'Pagare il bollo', day: '2027-01-04', weekday: 'lunedì', note: 'Alle poste', done: false },
        { id: 2, title: 'Pagare il bollo', day: '2027-01-09', weekday: 'sabato', done: true },
      ],
    });
  });

  it('Then its definition says that it only reads', () => {
    expect.assertions(1);

    expect(new ListDeadlinesTool().annotations).toEqual({
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    });
  });
});
