import { z } from 'zod';
import { toAssistantDeadline } from '@mappers';
import type { McpTool } from '@models';
import { deadlineDaySchema, deadlineIdSchema, deadlineNoteSchema, deadlineSchema, deadlineTitleSchema } from '@schemas';
import { deadlineService } from '@services';

/** `change_deadline`: moves a deadline, writes it better, or ticks it off. */
export class ChangeDeadlineTool implements McpTool {
  readonly name = 'change_deadline';
  readonly title = 'Change a deadline';
  readonly description =
    'Changes a deadline: its day, its title or its note, or whether it is done. What is left out stays as it is. Use it ' +
    'with done when the person says they have done it, and with day when it is put off. Returns the deadline as it is now.';
  readonly inputSchema = z
    .object({
      id: deadlineIdSchema,
      title: deadlineTitleSchema.optional(),
      day: deadlineDaySchema.optional(),
      note: deadlineNoteSchema.nullable().optional().describe('What helps to do it; null takes the note out.'),
      done: z.boolean().optional().describe('true when it is done, false to put it back among the ones to do.'),
    })
    .strict();
  readonly outputSchema = deadlineSchema;
  readonly annotations = { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false };

  /**
   * @param changes - the id, and what to change.
   * @returns the deadline as it is now.
   * @throws BadRequestError when a change breaks a rule: then nothing changes.
   * @throws NotFoundError when there is no deadline with that id.
   */
  async run({
    id,
    done,
    ...changes
  }: z.output<ChangeDeadlineTool['inputSchema']>): Promise<z.output<ChangeDeadlineTool['outputSchema']>> {
    const changed = await deadlineService.change(id, changes);
    return this.outputSchema.parse(
      toAssistantDeadline(done === undefined ? changed : await deadlineService.setDone(id, done)),
    );
  }
}

/** The instance the MCP server registers. */
export const changeDeadlineTool = new ChangeDeadlineTool();
