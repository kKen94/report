import { CONSTANTS } from '@constants';
import { dayAt, logger, morningNotice, timeAt, welcomeNotice } from '@helpers';
import { webPushIntegration } from '@integrations';
import { BadRequestError, NotFoundError, type NoticeAddress, type NoticePayload } from '@models';
import { noticeRepository } from '@repositories';
import { placeService } from './place.service.ts';
import { reportService } from './report.service.ts';

/** The morning notice: the title of the day, on the phone, at the time each browser asked for. */
export class NoticeService {
  /**
   * @returns the public half of the api's keys, which a browser asks for to take its notices from nobody else.
   */
  async publicKey(): Promise<string> {
    const { publicKey } = await noticeRepository.keys(() => webPushIntegration.newKeys());
    return publicKey;
  }

  /**
   * Sends the notice to a browser every morning from now on, and one right away: if that one shows up, so will the
   * others. Asking again changes the time.
   *
   * @param address - where the browser gets its notices.
   * @param time - when to send it, there where the person is, as `HH:MM`. Today's is not sent when that has gone by.
   * @param now - the moment it is asked.
   * @throws BadRequestError when the address is not of a browser's maker.
   * @throws NotFoundError when the maker says that the browser is not there any more.
   * @throws ServiceUnavailableError when the maker's server does not take the first notice: then nothing is kept.
   */
  async subscribe(address: NoticeAddress, time: string, now = new Date()): Promise<void> {
    if (!CONSTANTS.NOTICES.HOSTS.test(new URL(address.endpoint).hostname)) {
      throw new BadRequestError('The endpoint is not one of the browsers’ makers: Apple, Google, Mozilla or Microsoft');
    }
    if ((await this.send(address, welcomeNotice(time))) === 'gone') {
      throw new NotFoundError('The browser does not take notices any more: ask it for a new address');
    }
    const { day, clock } = await this.clock(now);
    await noticeRepository.save({ ...address, time, sentDay: time <= clock ? day : null });
  }

  /**
   * Stops the notices to a browser.
   *
   * @param endpoint - its address; when it was not there, nothing changes.
   */
  async unsubscribe(endpoint: string): Promise<void> {
    await noticeRepository.remove(endpoint);
  }

  /**
   * Sends the notice to the browsers whose time has come, once a day each. One that does not leave is tried again at the
   * next call, until it is too late for a morning notice.
   *
   * @param now - the moment.
   */
  async sendDue(now = new Date()): Promise<void> {
    const { day, clock } = await this.clock(now);
    const { day: oldestDay, clock: oldest } = await this.clock(new Date(now.getTime() - CONSTANTS.NOTICES.LATE_MS));
    const due = (await noticeRepository.list()).filter(
      ({ time, sentDay }) => sentDay !== day && time <= clock && (oldestDay < day || time > oldest),
    );
    if (due.length === 0) return;
    const notice = morningNotice(await reportService.write(now));
    for (const { sentDay, time: _time, ...address } of due) {
      if (!(await noticeRepository.markSent(address.endpoint, day))) continue;
      try {
        if ((await this.send(address, notice)) === 'gone') await noticeRepository.remove(address.endpoint);
      } catch (error: unknown) {
        await noticeRepository.markSent(address.endpoint, sentDay);
        logger.warn('The morning notice did not leave', { reason: (error as Error).message });
      }
    }
  }

  /**
   * @param address - the browser.
   * @param notice - the notice.
   * @returns whether it was taken, or the browser is gone.
   */
  private async send(address: NoticeAddress, notice: NoticePayload): Promise<'sent' | 'gone'> {
    const keys = await noticeRepository.keys(() => webPushIntegration.newKeys());
    return webPushIntegration.send(address, notice, keys);
  }

  /**
   * @param now - a moment.
   * @returns the day and the time it is, there where the person is.
   */
  private async clock(now: Date): Promise<{ day: string; clock: string }> {
    const { current } = await placeService.list();
    const timeZone = current?.timeZone ?? CONSTANTS.FIRST_TIME_ZONE;
    return { day: dayAt(now, timeZone), clock: timeAt(now, timeZone) };
  }
}

/** The instance the controllers and the other services use. */
export const noticeService = new NoticeService();
