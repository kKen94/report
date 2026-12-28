import { z } from 'zod';
import { toAssistantTrip } from '@mappers';
import type { McpTool } from '@models';
import { tripIdSchema, tripSchema } from '@schemas';
import { tripService } from '@services';

/** `remove_trip`: takes out a trip that is not going to be. */
export class RemoveTripTool implements McpTool {
  readonly name = 'remove_trip';
  readonly title = 'Remove a trip';
  readonly description =
    'Takes out a trip that is not going to be, or was written by mistake, with where they sleep. It cannot be undone, and ' +
    'it cancels no booking; one that is over leaves the report by itself. Returns the trip that was there.';
  readonly inputSchema = z.object({ id: tripIdSchema }).strict();
  readonly outputSchema = tripSchema;
  readonly annotations = { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false };

  /**
   * @param input - the id.
   * @returns the trip that was there.
   * @throws NotFoundError when there is none with that id.
   */
  async run({ id }: z.output<RemoveTripTool['inputSchema']>): Promise<z.output<RemoveTripTool['outputSchema']>> {
    return this.outputSchema.parse(toAssistantTrip(await tripService.remove(id)));
  }
}

/** The instance the MCP server registers. */
export const removeTripTool = new RemoveTripTool();
