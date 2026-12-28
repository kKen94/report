import { z } from 'zod';
import { toAssistantParcel } from '@mappers';
import type { McpTool } from '@models';
import { parcelSchema } from '@schemas';
import { parcelService } from '@services';

/** `list_parcels`: what is on its way, and what has arrived. */
export class ListParcelsTool implements McpTool {
  readonly name = 'list_parcels';
  readonly title = 'List the parcels';
  readonly description =
    'Lists the parcels on their way to the person, the nearest first, and the ones that arrived in the last two months, ' +
    'so that an old mail does not bring one back. Read it before save_parcel, which takes the id of the one to change.';
  readonly inputSchema = z.object({}).strict();
  readonly outputSchema = z.object({
    parcels: z.array(parcelSchema).describe('The parcels, the nearest first.'),
  });
  readonly annotations = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

  /**
   * @returns the parcels.
   */
  async run(): Promise<z.output<ListParcelsTool['outputSchema']>> {
    const parcels = await parcelService.listAll();
    return this.outputSchema.parse({ parcels: parcels.map(parcel => toAssistantParcel(parcel)) });
  }
}

/** The instance the MCP server registers. */
export const listParcelsTool = new ListParcelsTool();
