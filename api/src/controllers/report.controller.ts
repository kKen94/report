import { ReportDto } from 'dto';
import { Get, JsonController } from 'routing-controllers';
import { OpenAPI, ResponseSchema } from 'routing-controllers-openapi';
import { toReportDto } from '@mappers';
import { reportService } from '@services';

/** `GET /api/report`: the whole report of the day, which the app draws every page from and keeps for when it is offline. */
@JsonController('/report')
export class ReportController {
  /**
   * @returns the report, as it is now.
   */
  @Get()
  @OpenAPI({
    summary: 'The report of the day',
    description:
      'Everything the app shows: where the person is, the weather there, the appointments of the next 60 days, the ' +
      'deadlines, the parcels, the trips, the services at home and the news. The days and the hours are the ones of the ' +
      '`place`; every moment is in ISO 8601. The api answers with what it has kept, at once: how old it is says ' +
      '`readAt`, of the `weather` and of each of the `calendars`. What nobody knows is left out, and is never a zero.',
  })
  @ResponseSchema(ReportDto, { description: 'The report.' })
  async get(): Promise<ReportDto> {
    return toReportDto(await reportService.write());
  }
}
