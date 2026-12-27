import { HttpErrorDto, PlaceDto, PlaceListDto, PlaceSearchDto, ReportDto } from 'dto';
import { Body, Get, JsonController, Put, QueryParams } from 'routing-controllers';
import { OpenAPI, ResponseSchema } from 'routing-controllers-openapi';
import { toPlace, toPlaceListDto, toReportDto } from '@mappers';
import { placeService, reportService } from '@services';

/** The place the report is for: the ones to choose from, and the choice. */
@JsonController('/places')
export class PlaceController {
  /**
   * @param query - the name to look for.
   * @returns the places with that name.
   */
  @Get()
  @OpenAPI({
    summary: 'Looks for a place by its name',
    description:
      'The places whose name is, or begins with, the `name` given, of two letters or more: six at most, the most likely ' +
      'first, each with the `area` that tells it from the others and its `timeZone`. Open-Meteo is asked for them.',
  })
  @ResponseSchema(PlaceListDto, { description: 'The places; none when nothing has that name.' })
  @ResponseSchema(HttpErrorDto, { statusCode: 400, description: 'The name is missing, too short or too long.' })
  @ResponseSchema(HttpErrorDto, { statusCode: 503, description: 'Open-Meteo does not answer.' })
  async search(@QueryParams() { name }: PlaceSearchDto): Promise<PlaceListDto> {
    return toPlaceListDto(await placeService.search(name));
  }

  /**
   * @param place - the place, as the search gave it.
   * @returns the report, for that place.
   */
  @Put('/current')
  @OpenAPI({
    summary: 'Says where the person is',
    description:
      'From now on the report is for that place: the weather, and every day and hour. The answer is the new report, with ' +
      'the weather just read there; when it does not come, the report has the last one it had for that place, or none.',
  })
  @ResponseSchema(ReportDto, { description: 'The report, for the new place.' })
  @ResponseSchema(HttpErrorDto, { statusCode: 400, description: 'It is not a place, or its time zone does not exist.' })
  async choose(@Body() place: PlaceDto): Promise<ReportDto> {
    await placeService.choose(toPlace(place));
    return toReportDto(await reportService.write());
  }
}
