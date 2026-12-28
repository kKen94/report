import { z } from 'zod';
import { toAssistantDeadline } from '@mappers';
import type { McpTool } from '@models';
import { deadlineIdSchema, deadlineSchema } from '@schemas';
import { deadlineService } from '@services';

/** `remove_deadline`: takes out a deadline that should not be there. */
export class RemoveDeadlineTool implements McpTool {
  readonly name = 'remove_deadline';
  readonly title = 'Remove a deadline';
  readonly description =
    'Takes out a deadline written by mistake, or that is no longer needed. It cannot be undone; one that was done is ' +
    'ticked off with change_deadline instead. Returns the deadline that was there.';
  readonly inputSchema = z.object({ id: deadlineIdSchema }).strict();
  readonly outputSchema = deadlineSchema;
  readonly annotations = { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false };

  /**
   * @param input - the id.
   * @returns the deadline that was there.
   * @throws NotFoundError when there is none with that id.
   */
  async run({
    id,
  }: z.output<RemoveDeadlineTool['inputSchema']>): Promise<z.output<RemoveDeadlineTool['outputSchema']>> {
    return this.outputSchema.parse(toAssistantDeadline(await deadlineService.remove(id)));
  }
}

/** The instance the MCP server registers. */
export const removeDeadlineTool = new RemoveDeadlineTool();
