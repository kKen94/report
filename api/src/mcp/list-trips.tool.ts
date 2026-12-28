import { z } from 'zod';
import { toAssistantTrip } from '@mappers';
import type { McpTool } from '@models';
import { tripSchema } from '@schemas';
import { tripService } from '@services';

/** `list_trips`: where the person is going, and where they sleep. */
export class ListTripsTool implements McpTool {
  readonly name = 'list_trips';
  readonly title = 'List the trips';
  readonly description =
    'Lists the person’s trips that are not over, the one going on included, the nearest first, each with where they ' +
    'sleep and until when a booking can be cancelled. Each has the id that change_trip and remove_trip take. It has no ' +
    'flights nor trains: those are in the person’s calendar.';
  readonly inputSchema = z.object({}).strict();
  readonly outputSchema = z.object({ trips: z.array(tripSchema).describe('The trips, the nearest first.') });
  readonly annotations = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

  /**
   * @returns the trips.
   */
  async run(): Promise<z.output<ListTripsTool['outputSchema']>> {
    const trips = await tripService.list();
    return this.outputSchema.parse({ trips: trips.map(trip => toAssistantTrip(trip)) });
  }
}

/** The instance the MCP server registers. */
export const listTripsTool = new ListTripsTool();
