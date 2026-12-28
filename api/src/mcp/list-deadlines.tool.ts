import { z } from 'zod';
import { toAssistantDeadline } from '@mappers';
import type { McpTool } from '@models';
import { deadlineSchema } from '@schemas';
import { deadlineService } from '@services';

/** `list_deadlines`: what there is to do, and by when. */
export class ListDeadlinesTool implements McpTool {
  readonly name = 'list_deadlines';
  readonly title = 'List the deadlines';
  readonly description =
    'Lists what the person has to do by a day: the deadlines still to do, late ones included, and the ones done today, ' +
    'the nearest first. Each has the id that change_deadline and remove_deadline take. It has no appointments: those are ' +
    'in the person’s calendar.';
  readonly inputSchema = z.object({}).strict();
  readonly outputSchema = z.object({
    deadlines: z.array(deadlineSchema).describe('The deadlines, the nearest first.'),
  });
  readonly annotations = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

  /**
   * @returns the deadlines.
   */
  async run(): Promise<z.output<ListDeadlinesTool['outputSchema']>> {
    const deadlines = await deadlineService.list();
    return this.outputSchema.parse({ deadlines: deadlines.map(deadline => toAssistantDeadline(deadline)) });
  }
}

/** The instance the MCP server registers. */
export const listDeadlinesTool = new ListDeadlinesTool();
