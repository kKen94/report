import { z } from 'zod';
import { toAssistantPlace } from '@mappers';
import type { McpTool } from '@models';
import { assistantPlaceSchema, placeNameSchema } from '@schemas';
import { placeService } from '@services';

/** `find_places`: the places of a name, with the id the trips take. */
export class FindPlacesTool implements McpTool {
  readonly name = 'find_places';
  readonly title = 'Find a place';
  readonly description =
    'Looks for the town a trip arrives at by its name, for add_trip and change_trip, which take its id. Returns six at ' +
    'most, the most likely first, without countries and regions: when two could be the one, ask the person which. It ' +
    'gets the name alone, and saves nothing.';
  readonly inputSchema = z.object({ name: placeNameSchema }).strict();
  readonly outputSchema = z.object({
    places: z
      .array(assistantPlaceSchema)
      .describe('The places, the most likely first; none when nothing has that name.'),
  });
  readonly annotations = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true };

  /**
   * @param input - the name.
   * @returns the places.
   * @throws ServiceUnavailableError when the search does not answer.
   */
  async run({ name }: z.output<FindPlacesTool['inputSchema']>): Promise<z.output<FindPlacesTool['outputSchema']>> {
    const places = await placeService.search(name);
    return this.outputSchema.parse({ places: places.map(place => toAssistantPlace(place)) });
  }
}

/** The instance the MCP server registers. */
export const findPlacesTool = new FindPlacesTool();
