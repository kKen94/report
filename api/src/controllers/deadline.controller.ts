import { DeadlineDoneDto, DeadlineListDto, HttpErrorDto } from 'dto';
import { Body, JsonController, Param, Patch } from 'routing-controllers';
import { OpenAPI, ResponseSchema } from 'routing-controllers-openapi';
import { toDeadlineListDto } from '@mappers';
import { deadlineService } from '@services';

/** The deadlines, as the app changes them: it only ticks them off. An assistant writes them, through the MCP server. */
@JsonController('/deadlines')
export class DeadlineController {
  /**
   * @param id - the deadline.
   * @param body - whether it is done.
   * @returns the deadlines, as they are now.
   */
  @Patch('/:id')
  @OpenAPI({
    summary: 'Says whether a deadline is done',
    description:
      'It says how the deadline is, not that it changes, so it can be sent again, or late, with the same result. One done ' +
      'today stays among the `deadlines`, so it can be taken back; from tomorrow it is no longer there.',
  })
  @ResponseSchema(DeadlineListDto, { description: 'The ones to do and the ones done today, the nearest first.' })
  @ResponseSchema(HttpErrorDto, { statusCode: 400, description: 'The id is not a number, or `done` is missing.' })
  @ResponseSchema(HttpErrorDto, { statusCode: 404, description: 'No deadline has this id.' })
  async setDone(@Param('id') id: number, @Body() { done }: DeadlineDoneDto): Promise<DeadlineListDto> {
    await deadlineService.setDone(id, done);
    return toDeadlineListDto(await deadlineService.list());
  }
}
