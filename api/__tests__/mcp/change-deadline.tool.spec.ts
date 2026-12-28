import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ChangeDeadlineTool } from '@mcp';
import { NotFoundError } from '@models';
import { deadlineService } from '@services';
import { sampleDeadline } from '../support/sample-report.ts';
import { at } from '../support/sample-weather.ts';

// The service is replaced here, at the tool's edge.
describe('Given the change_deadline tool', () => {
  beforeEach(() => {
    vi.spyOn(deadlineService, 'change').mockResolvedValue(sampleDeadline({ day: '2027-01-08' }));
    vi.spyOn(deadlineService, 'setDone').mockResolvedValue(sampleDeadline({ doneAt: at(9) }));
  });

  it('Then only what the assistant gives is changed', async () => {
    expect.assertions(3);

    await expect(new ChangeDeadlineTool().run({ id: 1, day: '2027-01-08', note: null })).resolves.toMatchObject({
      day: '2027-01-08',
      weekday: 'venerdì',
    });
    expect(deadlineService.change).toHaveBeenCalledExactlyOnceWith(1, { day: '2027-01-08', note: null });
    expect(deadlineService.setDone).not.toHaveBeenCalled();
  });

  it.each([true, false])('Then with done it says whether it is done: %s', async done => {
    expect.assertions(2);

    await expect(new ChangeDeadlineTool().run({ id: 1, done })).resolves.toMatchObject({ done: true });
    expect(deadlineService.setDone).toHaveBeenCalledExactlyOnceWith(1, done);
  });

  it('Then when a change is refused it is not said to be done either', async () => {
    expect.assertions(2);
    vi.mocked(deadlineService.change).mockRejectedValue(new NotFoundError('There is no deadline with the id 9'));

    await expect(new ChangeDeadlineTool().run({ id: 9, done: true })).rejects.toBeInstanceOf(NotFoundError);
    expect(deadlineService.setDone).not.toHaveBeenCalled();
  });

  it('Then its definition says that it writes over what was there', () => {
    expect.assertions(1);

    expect(new ChangeDeadlineTool().annotations).toEqual({
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: true,
      openWorldHint: false,
    });
  });
});
