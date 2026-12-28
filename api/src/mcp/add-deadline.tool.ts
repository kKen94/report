import { z } from 'zod';
import { toAssistantDeadline } from '@mappers';
import type { McpTool } from '@models';
import { deadlineDaySchema, deadlineNoteSchema, deadlineSchema, deadlineTitleSchema } from '@schemas';
import { deadlineService } from '@services';

/** `add_deadline`: writes something to do by a day. */
export class AddDeadlineTool implements McpTool {
  readonly name = 'add_deadline';
  readonly title = 'Add a deadline';
  readonly description =
    'Writes something the person has to do by a day, which their daily report then shows and reminds them of. Use it ' +
    'when they say what they must do and by when; an appointment, with an hour, goes in their calendar instead. The same ' +
    'title on the same day is added once. Returns the deadline with its day of the week: tell the person the day, so they ' +
    'can correct it.';
  readonly inputSchema = z
    .object({
      title: deadlineTitleSchema,
      day: deadlineDaySchema,
      note: deadlineNoteSchema.optional(),
    })
    .strict();
  readonly outputSchema = deadlineSchema;
  readonly annotations = { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false };

  /**
   * @param deadline - what to do, and by which day.
   * @returns the deadline.
   * @throws BadRequestError when it breaks a rule, such as a day gone by.
   */
  async run({
    title,
    day,
    note,
  }: z.output<AddDeadlineTool['inputSchema']>): Promise<z.output<AddDeadlineTool['outputSchema']>> {
    return this.outputSchema.parse(toAssistantDeadline(await deadlineService.add({ title, day, note: note ?? null })));
  }
}

/** The instance the MCP server registers. */
export const addDeadlineTool = new AddDeadlineTool();
