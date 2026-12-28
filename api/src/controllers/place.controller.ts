import { HttpErrorDto, PlaceDto, PlaceListDto, PlaceSearchDto, PositionDto, ReportDto } from 'dto';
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

  /**
   * @param position - the point the person's device is at.
   * @returns the report, for that point.
   */
  @Put('/here')
  @OpenAPI({
    summary: 'Says at which point of the map the person is',
    description:
      'From now on the report is for that point, whose place has an `id` below zero and the name of the town, or `qui` ' +
      'until somebody says it. The point is kept, and goes to Open-Meteo and to Photon, which knows the names, with an error ' +
      'of about a kilometre. Within two kilometres of the last one nothing changes, so a device may say it often.',
  })
  @ResponseSchema(ReportDto, { description: 'The report, for that point.' })
  @ResponseSchema(HttpErrorDto, { statusCode: 400, description: 'It is not a point of the map.' })
  @ResponseSchema(HttpErrorDto, {
    statusCode: 503,
    description: 'Open-Meteo, which knows the hour there, does not answer: the report stays where it was.',
  })
  async follow(@Body() { latitude, longitude }: PositionDto): Promise<ReportDto> {
    await placeService.follow({ latitude, longitude });
    return toReportDto(await reportService.write());
  }
}
