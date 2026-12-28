import { CONSTANTS } from '@constants';
import { addDays, dayAt, departureNotice, errandKeyOf, logger, morningNotice, timeAt, welcomeNotice } from '@helpers';
import { webPushIntegration } from '@integrations';
import {
  BadRequestError,
  type Departure,
  NotFoundError,
  type NoticeAddress,
  type NoticeDelivery,
  type NoticeOffer,
  type NoticePayload,
  type NoticeSubscription,
  type NoticeWishes,
} from '@models';
import { noticeRepository } from '@repositories';
import { calendarService } from './calendar.service.ts';
import { departureService } from './departure.service.ts';
import { placeService } from './place.service.ts';
import { reportService } from './report.service.ts';

/**
 * The notices on the phone, for the browsers that asked for them: the title of the day in the morning, at the time each
 * one wants it, and the hour to leave at, shortly before.
 */
export class NoticeService {
  /**
   * @returns the public half of the api's keys, which a browser asks for to take its notices from nobody else, and
   *   whether there is a notice of when to leave.
   */
  async offer(): Promise<NoticeOffer> {
    const { publicKey } = await noticeRepository.keys(() => webPushIntegration.newKeys());
    return { publicKey, departures: departureService.isOn() };
  }

  /**
   * Sends a browser the notices it wants from now on, and one right away: if that one shows up, so will the others.
   * Asking again changes them.
   *
   * @param address - where the browser gets its notices.
   * @param wishes - which ones. Today's of the morning is not sent when its time has gone by.
   * @param now - the moment it is asked.
   * @throws BadRequestError when the address is not of a browser's maker, or there is nothing it wants.
   * @throws NotFoundError when the maker says that the browser is not there any more.
   * @throws ServiceUnavailableError when the maker's server does not take the first notice: then nothing is kept.
   */
  async subscribe(address: NoticeAddress, wishes: NoticeWishes, now = new Date()): Promise<void> {
    if (!CONSTANTS.NOTICES.HOSTS.test(new URL(address.endpoint).hostname)) {
      throw new BadRequestError('The endpoint is not one of the browsers’ makers: Apple, Google, Mozilla or Microsoft');
    }
    const { time, departures } = wishes;
    if (time === null && !departures) {
      throw new BadRequestError('Say the time of the morning notice, or ask for the one of when to leave');
    }
    const isLess = this.isLess(wishes, await noticeRepository.find(address.endpoint));
    if (!isLess && (await this.send(address, welcomeNotice(wishes))) === 'gone') {
      throw new NotFoundError('The browser does not take notices any more: ask it for a new address');
    }
    const { day, clock } = await this.clock(now);
    await noticeRepository.save({ ...address, ...wishes, sentDay: time !== null && time <= clock ? day : null });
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
   * Sends the notices whose time has come. One that does not leave is tried again at the next call, until it is too late
   * for it to be of use.
   *
   * @param now - the moment.
   */
  async sendDue(now = new Date()): Promise<void> {
    const browsers = await noticeRepository.list();
    await Promise.all([this.sendMornings(browsers, now), this.sendDepartures(browsers, now)]);
  }

  /**
   * Sends the morning notice to the browsers whose time has come, once a day each.
   *
   * @param browsers - all of them.
   * @param now - the moment.
   */
  private async sendMornings(browsers: readonly NoticeSubscription[], now: Date): Promise<void> {
    const { day, clock } = await this.clock(now);
    const { day: oldestDay, clock: oldest } = await this.clock(new Date(now.getTime() - CONSTANTS.NOTICES.LATE_MS));
    const due = browsers.filter(
      ({ time, sentDay }) => time !== null && sentDay !== day && time <= clock && (oldestDay < day || time > oldest),
    );
    if (due.length === 0) return;
    const notice = morningNotice(await reportService.write(now));
    for (const { endpoint, p256dh, auth, sentDay } of due) {
      const mark = async (isSent: boolean): Promise<boolean> =>
        noticeRepository.markSent(endpoint, isSent ? day : sentDay);
      await this.sendOnce({ endpoint, p256dh, auth }, notice, mark);
    }
  }

  /**
   * Tells the browsers that want to know it that it is nearly time to leave, once for each appointment.
   *
   * @param browsers - all of them.
   * @param now - the moment.
   */
  private async sendDepartures(browsers: readonly NoticeSubscription[], now: Date): Promise<void> {
    const wanting = browsers.filter(({ departures }) => departures);
    if (wanting.length === 0) return;
    const { current: place } = await placeService.list();
    if (place === null) return;
    const { timeZone } = place;
    const today = dayAt(now, timeZone);
    const agenda = await calendarService.agenda({ from: today, to: addDays(today, 2), timeZone });
    const appointments = departureService.on(agenda, place).flatMap(day => day.appointments);
    const due = appointments.flatMap(one => {
      const key = errandKeyOf(one);
      if (one.allDay || key === undefined || one.start <= now) return [];
      const { title, start, departure } = one;
      return departure && this.isNearly(departure, now) ? [{ key, title, start, departure }] : [];
    });
    for (const { endpoint, p256dh, auth, told } of wanting) {
      const next = due.find(({ key }) => !told.includes(key));
      if (next === undefined) continue;
      // Each begins with its hour: the ones gone by are not told again, so they are not remembered either.
      const ahead = told.filter(key => key > now.toISOString());
      const mark = async (isSent: boolean): Promise<boolean> =>
        noticeRepository.markTold(endpoint, isSent ? [...ahead, next.key] : told);
      await this.sendOnce({ endpoint, p256dh, auth }, departureNotice(next, now, timeZone), mark, {
        lastsMs: next.departure.at.getTime() + CONSTANTS.DEPARTURES.NOTICE_LATE_MS - now.getTime(),
        urgency: 'high',
      });
    }
  }

  /**
   * @param departure - when to leave for an appointment.
   * @param now - the moment.
   * @returns whether it is time to say it: from shortly before, and not when one has surely gone by now.
   */
  private isNearly({ at }: Departure, now: Date): boolean {
    const { NOTICE_MS, NOTICE_LATE_MS } = CONSTANTS.DEPARTURES;
    const left = at.getTime() - now.getTime();
    return left <= NOTICE_MS && left > -NOTICE_LATE_MS;
  }

  /**
   * Sends a notice that is to go once. It is said before that it has gone, and taken back when it does not leave: if the
   * api stops in the middle, a notice that does not come is better than one that comes again every minute.
   *
   * @param address - the browser: it is forgotten when it is gone.
   * @param notice - the notice.
   * @param mark - says that it has gone, or takes it back; false when somebody had already said so.
   * @param delivery - how it travels.
   */
  private async sendOnce(
    address: NoticeAddress,
    notice: NoticePayload,
    mark: (isSent: boolean) => Promise<boolean>,
    delivery?: NoticeDelivery,
  ): Promise<void> {
    if (!(await mark(true))) return;
    try {
      if ((await this.send(address, notice, delivery)) === 'gone') await noticeRepository.remove(address.endpoint);
    } catch (error: unknown) {
      await mark(false);
      logger.warn('A notice did not leave', { reason: (error as Error).message });
    }
  }

  /**
   * @param wishes - what a browser asks for.
   * @param before - what it had, if it had something.
   * @returns whether it only takes something away: it needs no notice to see that they arrive.
   */
  private isLess({ time, departures }: NoticeWishes, before: NoticeSubscription | undefined): boolean {
    if (before === undefined) return false;
    const isMore = (time !== null && time !== before.time) || (departures && !before.departures);
    return !isMore && (time !== before.time || departures !== before.departures);
  }

  /**
   * @param address - the browser.
   * @param notice - the notice.
   * @param delivery - how it travels: the usual one is good for an hour.
   * @returns whether it was taken, or the browser is gone.
   */
  private async send(
    address: NoticeAddress,
    notice: NoticePayload,
    delivery: NoticeDelivery = CONSTANTS.NOTICES.DELIVERY,
  ): Promise<'sent' | 'gone'> {
    const keys = await noticeRepository.keys(() => webPushIntegration.newKeys());
    return webPushIntegration.send(address, notice, keys, delivery);
  }

  /**
   * @param now - a moment.
   * @returns the day and the time it is, there where the person is.
   */
  private async clock(now: Date): Promise<{ day: string; clock: string }> {
    const timeZone = await placeService.timeZone();
    return { day: dayAt(now, timeZone), clock: timeAt(now, timeZone) };
  }
}

/** The instance the controllers and the other services use. */
export const noticeService = new NoticeService();
