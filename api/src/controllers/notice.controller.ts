import { HttpErrorDto, NoticeAddressDto, NoticeKeyDto, NoticeSubscriptionDto } from 'dto';
import { Body, Get, HttpCode, JsonController, OnUndefined, Post, Put } from 'routing-controllers';
import { OpenAPI, ResponseSchema } from 'routing-controllers-openapi';
import { noticeService } from '@services';

/** The morning notice: which browsers want it, and when. */
@JsonController('/notices')
export class NoticeController {
  /**
   * @returns the key a browser needs to take the notices.
   */
  @Get('/key')
  @OpenAPI({
    summary: 'The key the notices are signed with',
    description:
      'The public half of the api’s VAPID keys: the browser asks its maker for an address that takes the notices signed ' +
      'with the other half alone. It never changes.',
  })
  @ResponseSchema(NoticeKeyDto, { description: 'The key.' })
  async key(): Promise<NoticeKeyDto> {
    return Object.assign(new NoticeKeyDto(), { publicKey: await noticeService.publicKey() });
  }

  /**
   * @param body - the browser's address and keys, and when it wants the notice.
   */
  @Put()
  @HttpCode(204)
  @OnUndefined(204)
  @OpenAPI({
    summary: 'Asks for the morning notice, or changes its time',
    description:
      'Every morning at the `time` given, there where the person is, the browser gets the title of the day with the first ' +
      'appointment and what is due. It gets a first notice right away, to try the way: when that cannot leave, nothing is ' +
      'kept. The same browser asking again changes the time.',
  })
  @ResponseSchema(HttpErrorDto, {
    statusCode: 400,
    description: 'A value is wrong, or the `endpoint` is not of a browser’s maker.',
  })
  @ResponseSchema(HttpErrorDto, { statusCode: 404, description: 'The browser does not take notices any more.' })
  @ResponseSchema(HttpErrorDto, { statusCode: 503, description: 'The maker’s server does not take the notice.' })
  async subscribe(@Body() { endpoint, p256dh, auth, time }: NoticeSubscriptionDto): Promise<void> {
    await noticeService.subscribe({ endpoint, p256dh, auth }, time);
  }

  /**
   * @param body - the browser's address.
   */
  @Post('/stop')
  @HttpCode(204)
  @OnUndefined(204)
  @OpenAPI({
    summary: 'Stops the morning notice',
    description:
      'The browser gets no more notices, and its address is forgotten. When it was not there, nothing changes.',
  })
  @ResponseSchema(HttpErrorDto, { statusCode: 400, description: 'The `endpoint` is missing.' })
  async unsubscribe(@Body() { endpoint }: NoticeAddressDto): Promise<void> {
    await noticeService.unsubscribe(endpoint);
  }
}
