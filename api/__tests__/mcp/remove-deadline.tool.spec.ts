import { describe, expect, it, vi } from 'vitest';
import { RemoveDeadlineTool } from '@mcp';
import { deadlineService } from '@services';
import { sampleDeadline } from '../support/sample-report.ts';

// The service is replaced here, at the tool's edge.
describe('Given the remove_deadline tool', () => {
  it('Then the deadline is taken out, and the assistant reads the one that was there', async () => {
    expect.assertions(2);
    const remove = vi.spyOn(deadlineService, 'remove').mockResolvedValue(sampleDeadline());

    await expect(new RemoveDeadlineTool().run({ id: 1 })).resolves.toMatchObject({ id: 1, title: 'Pagare il bollo' });
    expect(remove).toHaveBeenCalledExactlyOnceWith(1);
  });

  it('Then its definition says that it takes something away', () => {
    expect.assertions(1);

    expect(new RemoveDeadlineTool().annotations).toEqual({
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: true,
      openWorldHint: false,
    });
  });
});
