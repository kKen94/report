import { HttpErrorDto, ParcelArrivedDto, ParcelListDto } from 'dto';
import { Body, JsonController, Param, Patch } from 'routing-controllers';
import { OpenAPI, ResponseSchema } from 'routing-controllers-openapi';
import { toParcelListDto } from '@mappers';
import { parcelService } from '@services';

/**
 * The parcels, as the app changes them: it only says that one has arrived. An assistant writes them, through the MCP
 * server.
 */
@JsonController('/parcels')
export class ParcelController {
  /**
   * @param id - the parcel.
   * @param body - whether it has arrived.
   * @returns the parcels, as they are now.
   */
  @Patch('/:id')
  @OpenAPI({
    summary: 'Says whether a parcel has arrived',
    description:
      'It says how the parcel is, not that it changes, so it can be sent again, or late, with the same result. One that ' +
      'arrived today stays among the `parcels`, so it can be taken back; from tomorrow it is no longer there.',
  })
  @ResponseSchema(ParcelListDto, {
    description: 'The ones on their way and the ones that arrived today, the nearest first.',
  })
  @ResponseSchema(HttpErrorDto, { statusCode: 400, description: 'The id is not a number, or `arrived` is missing.' })
  @ResponseSchema(HttpErrorDto, { statusCode: 404, description: 'No parcel has this id.' })
  async setArrived(@Param('id') id: number, @Body() { arrived }: ParcelArrivedDto): Promise<ParcelListDto> {
    await parcelService.setArrived(id, arrived);
    return toParcelListDto(await parcelService.list());
  }
}
