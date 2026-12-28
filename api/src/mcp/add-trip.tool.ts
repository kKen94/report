import { z } from 'zod';
import { toAssistantTrip, toStay } from '@mappers';
import type { McpTool } from '@models';
import {
  placeIdSchema,
  stayInputSchema,
  tripFirstDaySchema,
  tripLastDaySchema,
  tripNameSchema,
  tripNoteSchema,
  tripSchema,
} from '@schemas';
import { tripService } from '@services';

/** `add_trip`: writes a trip, with where they sleep. */
export class AddTripTool implements McpTool {
  readonly name = 'add_trip';
  readonly title = 'Add a trip';
  readonly description =
    'Writes a trip, which the person’s daily report then counts the days to, with the hour, the light and the weather ' +
    'there and where they sleep. Use it when they have decided one, and ask find_places for the id of the place first. ' +
    'Flights and appointments go in their calendar instead. The same name with the same first day is one trip: a second ' +
    'time it takes what is new, and keeps the stays it does not name; change_trip puts one right, or takes it out. Returns ' +
    'the trip: tell the person the place, the days and the nights, so they can correct them.';
  readonly inputSchema = z
    .object({
      name: tripNameSchema,
      placeId: placeIdSchema,
      firstDay: tripFirstDaySchema,
      lastDay: tripLastDaySchema,
      note: tripNoteSchema.optional(),
      stays: z.array(stayInputSchema).optional().describe('Where they sleep, once it is booked.'),
    })
    .strict();
  readonly outputSchema = tripSchema;
  // A second time it writes over the days, the place and the note there were.
  readonly annotations = { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false };

  /**
   * @param trip - the trip.
   * @returns the trip, as the report has it.
   * @throws BadRequestError when it breaks a rule, such as a stay out of its days.
   * @throws NotFoundError when no place has that id.
   * @throws ServiceUnavailableError when Open-Meteo, which knows the places, does not answer.
   */
  async run({
    note,
    stays = [],
    ...trip
  }: z.output<AddTripTool['inputSchema']>): Promise<z.output<AddTripTool['outputSchema']>> {
    const added = await tripService.add({ ...trip, note: note ?? null, stays: stays.map(stay => toStay(stay)) });
    return this.outputSchema.parse(toAssistantTrip(added));
  }
}

/** The instance the MCP server registers. */
export const addTripTool = new AddTripTool();
