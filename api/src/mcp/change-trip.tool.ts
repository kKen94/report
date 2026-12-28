import { z } from 'zod';
import { toAssistantTrip, toStay } from '@mappers';
import type { McpTool } from '@models';
import {
  placeIdSchema,
  stayInputSchema,
  tripFirstDaySchema,
  tripIdSchema,
  tripLastDaySchema,
  tripNameSchema,
  tripNoteSchema,
  tripSchema,
} from '@schemas';
import { tripService } from '@services';

/** `change_trip`: moves a trip, or writes where they sleep. */
export class ChangeTripTool implements McpTool {
  readonly name = 'change_trip';
  readonly title = 'Change a trip';
  readonly description =
    'Changes a trip: its name, its place, its days, its note, or where they sleep. What is left out stays as it is, but ' +
    'the stays go all together: read them with list_trips first, and give back the ones that stay with the one that ' +
    'changes. Returns the trip as it is now.';
  readonly inputSchema = z
    .object({
      id: tripIdSchema,
      name: tripNameSchema.optional(),
      placeId: placeIdSchema.optional(),
      firstDay: tripFirstDaySchema.optional(),
      lastDay: tripLastDaySchema.optional(),
      note: tripNoteSchema.nullable().optional().describe('What helps to have at hand; null takes the note out.'),
      stays: z
        .array(stayInputSchema)
        .optional()
        .describe('All the places to sleep, in place of the ones there are: one that is not here is taken out.'),
    })
    .strict();
  readonly outputSchema = tripSchema;
  readonly annotations = { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false };

  /**
   * @param changes - the id, and what to change.
   * @returns the trip as it is now.
   * @throws BadRequestError when the trip would break a rule: then nothing changes.
   * @throws NotFoundError when there is no trip, or no place, with that id.
   * @throws ServiceUnavailableError when Open-Meteo, which knows the places, does not answer.
   */
  async run({
    id,
    stays,
    ...changes
  }: z.output<ChangeTripTool['inputSchema']>): Promise<z.output<ChangeTripTool['outputSchema']>> {
    const changed = await tripService.change(id, { ...changes, stays: stays?.map(stay => toStay(stay)) });
    return this.outputSchema.parse(toAssistantTrip(changed));
  }
}

/** The instance the MCP server registers. */
export const changeTripTool = new ChangeTripTool();
