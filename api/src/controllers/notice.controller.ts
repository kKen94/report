import { HttpErrorDto, NoticeAddressDto, NoticeKeyDto, NoticeSubscriptionDto } from 'dto';
import { Body, Get, HttpCode, JsonController, OnUndefined, Post, Put } from 'routing-controllers';
import { OpenAPI, ResponseSchema } from 'routing-controllers-openapi';
import { noticeService } from '@services';

/** The notices: which browsers want them, and which ones. */
@JsonController('/notices')
export class NoticeController {
  /**
   * @returns the key a browser needs to take the notices, and which ones there are.
   */
  @Get('/key')
  @OpenAPI({
    summary: 'The key the notices are signed with',
    description:
      'The public half of the api’s VAPID keys: the browser asks its maker for an address that takes the notices signed ' +
      'with the other half alone. It never changes. `departures` says whether there is a notice of when to leave too: ' +
      'only where the server has what it takes to know it.',
  })
  @ResponseSchema(NoticeKeyDto, { description: 'The key, and what there is to ask for.' })
  async key(): Promise<NoticeKeyDto> {
    return Object.assign(new NoticeKeyDto(), await noticeService.offer());
  }

  /**
   * @param body - the browser's address and keys, and the notices it wants.
   */
  @Put()
  @HttpCode(204)
  @OnUndefined(204)
  @OpenAPI({
    summary: 'Asks for the notices, or changes which ones',
    description:
      'With a `time`, every morning at that time, there where the person is, the browser gets the title of the day with ' +
      'the first appointment and what is due. With `departures`, it is told ten minutes before it is time to leave for an ' +
      'appointment. It gets a first notice right away, to try the way: when that cannot leave, nothing is kept. The same ' +
      'browser asking again has what it asks for now, and no first notice when it only takes one of the two away.',
  })
  @ResponseSchema(HttpErrorDto, {
    statusCode: 400,
    description: 'A value is wrong, nothing is asked for, or the `endpoint` is not of a browser’s maker.',
  })
  @ResponseSchema(HttpErrorDto, { statusCode: 404, description: 'The browser does not take notices any more.' })
  @ResponseSchema(HttpErrorDto, { statusCode: 503, description: 'The maker’s server does not take the notice.' })
  async subscribe(@Body() { endpoint, p256dh, auth, time, departures = false }: NoticeSubscriptionDto): Promise<void> {
    await noticeService.subscribe({ endpoint, p256dh, auth }, { time: time ?? null, departures });
  }

  /**
   * @param body - the browser's address.
   */
  @Post('/stop')
  @HttpCode(204)
  @OnUndefined(204)
  @OpenAPI({
    summary: 'Stops the notices',
    description:
      'The browser gets no more notices, and its address is forgotten. When it was not there, nothing changes.',
  })
  @ResponseSchema(HttpErrorDto, { statusCode: 400, description: 'The `endpoint` is missing.' })
  async unsubscribe(@Body() { endpoint }: NoticeAddressDto): Promise<void> {
    await noticeService.unsubscribe(endpoint);
  }
}
