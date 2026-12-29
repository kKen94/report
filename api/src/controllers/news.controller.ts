import { HttpErrorDto, StoryListDto } from 'dto';
import { Get, JsonController, Param } from 'routing-controllers';
import { OpenAPI, ResponseSchema } from 'routing-controllers-openapi';
import { toStoryListDto } from '@mappers';
import { newsService } from '@services';

/** The news of the days gone by: the ones of the day are in the report. */
@JsonController('/news')
export class NewsController {
  /**
   * @param day - the day, as `YYYY-MM-DD`.
   * @returns the stories there were to read.
   */
  @Get('/:day')
  @OpenAPI({
    summary: 'Gives the stories there were to read on a day',
    description:
      'The days there are to ask for are in the report, under `news.earlier`: the news of a day are kept for two weeks.',
  })
  @ResponseSchema(StoryListDto, { description: 'The stories, in the order to read them.' })
  @ResponseSchema(HttpErrorDto, { statusCode: 404, description: 'There are no stories of that day, or it is not one.' })
  async read(@Param('day') day: string): Promise<StoryListDto> {
    return toStoryListDto(await newsService.on(day));
  }
}
