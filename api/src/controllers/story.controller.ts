import { HttpErrorDto, SavedStoriesDto, StoryListDto, StorySavedDto } from 'dto';
import { Body, Get, JsonController, Param, Patch } from 'routing-controllers';
import { OpenAPI, ResponseSchema } from 'routing-controllers-openapi';
import { toSavedStoriesDto, toStoryListDto } from '@mappers';
import { savedStoryService } from '@services';

/** The stories the person saves among the news, to read them later or again. */
@JsonController('/stories')
export class StoryController {
  /**
   * @returns the stories that are saved.
   */
  @Get('/saved')
  @OpenAPI({
    summary: 'Gives the stories the person has saved',
    description: 'They are kept whole, so they are there when the news of their day are not any more.',
  })
  @ResponseSchema(StoryListDto, { description: 'The stories, the last one saved first.' })
  async saved(): Promise<StoryListDto> {
    return toStoryListDto(await savedStoryService.list());
  }

  /**
   * @param id - the story.
   * @param body - whether it is saved.
   * @returns which stories are saved now.
   */
  @Patch('/:id')
  @OpenAPI({
    summary: 'Says whether a story is saved',
    description:
      'It says how the story is, not that it changes, so it can be sent again, or late, with the same result. One that ' +
      'is taken off is remembered for a day, so it can be put back.',
  })
  @ResponseSchema(SavedStoriesDto, { description: 'The ids of the ones that are saved, the last one saved first.' })
  @ResponseSchema(HttpErrorDto, { statusCode: 400, description: '`saved` is missing.' })
  @ResponseSchema(HttpErrorDto, { statusCode: 404, description: 'No story of the last two weeks has this id.' })
  async setSaved(@Param('id') id: string, @Body() { saved }: StorySavedDto): Promise<SavedStoriesDto> {
    await savedStoryService.setSaved(id, saved);
    return toSavedStoriesDto(await savedStoryService.list());
  }
}
