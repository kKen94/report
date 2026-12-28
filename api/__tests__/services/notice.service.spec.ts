import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CONSTANTS } from '@constants';
import { logger } from '@helpers';
import { webPushIntegration } from '@integrations';
import {
  type Appointment,
  BadRequestError,
  NotFoundError,
  type NoticeSubscription,
  ServiceUnavailableError,
} from '@models';
import { noticeRepository } from '@repositories';
import { NoticeService, calendarService, departureService, placeService, reportService } from '@services';
import { SURGERY_ADDRESS, THEATRE_ADDRESS } from '../mocks/departure.mock.ts';
import { NOTICE_KEYS, PHONE } from '../mocks/notice.mock.ts';
import { TOWN } from '../mocks/place.mock.ts';
import { appointment, sampleReport, wholeDay } from '../support/sample-report.ts';
import { at } from '../support/sample-weather.ts';

// The repository, the makers' servers, the place, the agenda and the report are replaced here, at the service's edge.
describe('Given the notice service', () => {
  const service = new NoticeService();
  const kept: NoticeSubscription = {
    ...PHONE,
    time: '07:00',
    departures: false,
    sentDay: '2027-01-03',
    told: [],
  };

  /** Makes the browsers the ones given. */
  const browsers = (...changes: Partial<NoticeSubscription>[]): void => {
    vi.spyOn(noticeRepository, 'list').mockResolvedValue(changes.map(change => ({ ...kept, ...change })));
  };

  beforeEach(() => {
    vi.spyOn(placeService, 'timeZone').mockResolvedValue('Europe/Rome');
    vi.spyOn(noticeRepository, 'keys').mockImplementation(async make => Promise.resolve(make()));
    vi.spyOn(webPushIntegration, 'newKeys').mockReturnValue(NOTICE_KEYS);
    vi.spyOn(webPushIntegration, 'send').mockResolvedValue('sent');
    vi.spyOn(noticeRepository, 'find').mockResolvedValue(undefined);
    vi.spyOn(noticeRepository, 'save').mockResolvedValue();
    vi.spyOn(noticeRepository, 'remove').mockResolvedValue();
    vi.spyOn(noticeRepository, 'markSent').mockResolvedValue(true);
    vi.spyOn(noticeRepository, 'markTold').mockResolvedValue(true);
    vi.spyOn(reportService, 'write').mockResolvedValue(sampleReport());
  });

  it.each([true, false])(
    'Then the key it gives is the public one, and it says whether it knows when to leave: %s',
    async isOn => {
      expect.assertions(1);
      vi.spyOn(departureService, 'isOn').mockReturnValue(isOn);

      await expect(service.offer()).resolves.toEqual({ publicKey: 'public', departures: isOn });
    },
  );

  describe('When a browser asks for the notices', () => {
    it.each([
      ['07:00', at(6.5), null],
      ['07:00', at(7), '2027-01-04'],
      ['07:00', at(9), '2027-01-04'],
    ])('Then at %s, asked at %o, it gets a first one now, and is kept', async (time, now, sentDay) => {
      expect.assertions(2);

      await service.subscribe(PHONE, { time, departures: false }, now);

      expect(webPushIntegration.send).toHaveBeenCalledExactlyOnceWith(
        PHONE,
        expect.objectContaining({ notification: expect.objectContaining({ title: 'Avviso attivo' }) as unknown }),
        NOTICE_KEYS,
        { lastsMs: CONSTANTS.HOUR_MS, urgency: 'normal' },
      );
      expect(noticeRepository.save).toHaveBeenCalledExactlyOnceWith({ ...PHONE, time, departures: false, sentDay });
    });

    it('Then it can want the one of when to leave alone, and not none at all', async () => {
      expect.assertions(4);

      await service.subscribe(PHONE, { time: null, departures: true }, at(9));

      expect(webPushIntegration.send).toHaveBeenCalledTimes(1);
      expect(noticeRepository.save).toHaveBeenCalledExactlyOnceWith({
        ...PHONE,
        time: null,
        departures: true,
        sentDay: null,
      });
      await expect(service.subscribe(PHONE, { time: null, departures: false })).rejects.toBeInstanceOf(BadRequestError);
      expect(noticeRepository.save).toHaveBeenCalledTimes(1);
    });

    it.each([
      ['another time', { time: '08:00', departures: true }, 1],
      ['the same again, to try the way', { time: '07:00', departures: true }, 1],
      ['the morning one no more', { time: null, departures: true }, 0],
      ['the one of when to leave no more', { time: '07:00', departures: false }, 0],
      ['another time, and the other one no more', { time: '08:00', departures: false }, 1],
    ])(
      'Then one that had both and asks for %s gets a first notice only if something is new',
      async (_case, wishes, times) => {
        expect.assertions(2);
        vi.mocked(noticeRepository.find).mockResolvedValue({ ...kept, departures: true });

        await service.subscribe(PHONE, wishes, at(6));

        expect(webPushIntegration.send).toHaveBeenCalledTimes(times);
        expect(noticeRepository.save).toHaveBeenCalledExactlyOnceWith({ ...PHONE, ...wishes, sentDay: null });
      },
    );

    it('Then one that had the morning one and wants the other too gets a first notice', async () => {
      expect.assertions(1);
      vi.mocked(noticeRepository.find).mockResolvedValue(kept);

      await service.subscribe(PHONE, { time: '07:00', departures: true });

      expect(webPushIntegration.send).toHaveBeenCalledTimes(1);
    });

    it.each([
      'https://10.0.0.10/push',
      'https://push.apple.com.example.com/x',
      'https://example.com/push.apple.com',
      'https://localhost/fcm.googleapis.com',
    ])('Then an address of nobody’s maker is refused, and never called: %s', async endpoint => {
      expect.assertions(3);

      await expect(service.subscribe({ ...PHONE, endpoint }, kept)).rejects.toBeInstanceOf(BadRequestError);
      expect(webPushIntegration.send).not.toHaveBeenCalled();
      expect(noticeRepository.save).not.toHaveBeenCalled();
    });

    it.each([
      'https://web.push.apple.com/x',
      'https://fcm.googleapis.com/fcm/send/x',
      'https://updates.push.services.mozilla.com/wpush/v2/x',
      'https://db5p.notify.windows.com/w/?token=x',
    ])('Then one of a maker is taken: %s', async endpoint => {
      expect.assertions(1);

      await service.subscribe({ ...PHONE, endpoint }, kept);

      expect(noticeRepository.save).toHaveBeenCalledTimes(1);
    });

    it('Then nothing is kept when the first notice does not leave', async () => {
      expect.assertions(3);
      vi.mocked(webPushIntegration.send).mockResolvedValueOnce('gone');

      await expect(service.subscribe(PHONE, kept)).rejects.toBeInstanceOf(NotFoundError);

      vi.mocked(webPushIntegration.send).mockRejectedValueOnce(new ServiceUnavailableError('No answer'));

      await expect(service.subscribe(PHONE, kept)).rejects.toBeInstanceOf(ServiceUnavailableError);
      expect(noticeRepository.save).not.toHaveBeenCalled();
    });

    it('Then it is forgotten when it asks to stop', async () => {
      expect.assertions(1);

      await service.unsubscribe(PHONE.endpoint);

      expect(noticeRepository.remove).toHaveBeenCalledExactlyOnceWith(PHONE.endpoint);
    });
  });

  describe('When the time comes', () => {
    it.each([
      ['a minute before', at(7 - 1 / 60), 0],
      ['on time', at(7), 1],
      ['up to an hour late, if the api was off', at(8 - 1 / 60), 1],
      ['later than that', at(8), 0],
    ])('Then %s it is sent, or not', async (_case, now, times) => {
      expect.assertions(3);
      browsers({});

      await service.sendDue(now);

      expect(webPushIntegration.send).toHaveBeenCalledTimes(times);
      expect(noticeRepository.markSent).toHaveBeenCalledTimes(times);
      expect(reportService.write).toHaveBeenCalledTimes(times);
    });

    it('Then it is the time of the place the person is in', async () => {
      expect.assertions(2);
      browsers({});
      vi.mocked(placeService.timeZone).mockResolvedValue('Europe/Lisbon');

      await service.sendDue(at(7));

      expect(webPushIntegration.send).not.toHaveBeenCalled();

      await service.sendDue(at(8));

      expect(webPushIntegration.send).toHaveBeenCalledTimes(1);
    });

    it('Then just after midnight, what was due an hour before is of a day that is over', async () => {
      expect.assertions(1);
      browsers({ time: '00:10' }, { time: '23:50' });

      await service.sendDue(at(0.5));

      expect(vi.mocked(noticeRepository.markSent).mock.calls).toEqual([[PHONE.endpoint, '2027-01-04']]);
    });

    it('Then one that had it already, that another look is sending, or that does not want it gets none', async () => {
      expect.assertions(1);
      browsers({ sentDay: '2027-01-04' }, {}, { time: null });
      vi.mocked(noticeRepository.markSent).mockResolvedValue(false);

      await service.sendDue(at(7));

      expect(webPushIntegration.send).not.toHaveBeenCalled();
    });

    it('Then a browser that is gone is forgotten', async () => {
      expect.assertions(1);
      browsers({});
      vi.mocked(webPushIntegration.send).mockResolvedValue('gone');

      await service.sendDue(at(7));

      expect(noticeRepository.remove).toHaveBeenCalledExactlyOnceWith(PHONE.endpoint);
    });

    it('Then one that did not leave is tried again later, and does not stop the others', async () => {
      expect.assertions(3);
      const tablet = 'https://web.push.apple.com/tablet';
      browsers({}, { endpoint: tablet });
      vi.mocked(webPushIntegration.send).mockRejectedValueOnce(new ServiceUnavailableError('No answer'));
      const warn = vi.spyOn(logger, 'warn');

      await service.sendDue(at(7));

      expect(vi.mocked(noticeRepository.markSent).mock.calls).toEqual([
        [PHONE.endpoint, '2027-01-04'],
        [PHONE.endpoint, '2027-01-03'],
        [tablet, '2027-01-04'],
      ]);
      expect(vi.mocked(webPushIntegration.send).mock.calls.map(([address]) => address)).toEqual([
        PHONE,
        { ...PHONE, endpoint: tablet },
      ]);
      expect(warn).toHaveBeenCalledExactlyOnceWith('A notice did not leave', { reason: 'No answer' });
    });

    it('Then with nobody to send it to, the report is not even written', async () => {
      expect.assertions(1);
      browsers();

      await service.sendDue();

      expect(reportService.write).not.toHaveBeenCalled();
    });
  });

  describe('When it is nearly time to leave', () => {
    const dinner = {
      ...appointment('Cena', 20.5),
      where: SURGERY_ADDRESS,
      departure: { at: at(20), minutes: 24 },
    } as Appointment;
    /** What each is remembered by, once it has been told: the dinner, and one of the morning. */
    const dinnerKey = `${at(20.5).toISOString()} ${SURGERY_ADDRESS}`;
    const goneKey = `${at(9).toISOString()} ${THEATRE_ADDRESS}`;

    /** Writes the appointments in the agenda, each with when to leave for it if somebody knows. */
    const agenda = (...appointments: Appointment[]): void => {
      vi.spyOn(calendarService, 'agenda').mockResolvedValue([]);
      vi.spyOn(departureService, 'on').mockReturnValue([{ day: '2027-01-04', appointments }]);
    };

    /** The titles of the notices that have been sent, with whom to. */
    const sent = (): [string, string][] =>
      vi
        .mocked(webPushIntegration.send)
        .mock.calls.map(([{ endpoint }, { notification }]) => [endpoint, notification.title]);

    beforeEach(() => {
      vi.spyOn(placeService, 'list').mockResolvedValue({ current: TOWN, recent: [] });
      browsers({ time: null, departures: true });
      agenda(dinner);
    });

    it.each([
      ['eleven minutes before', at(20 - 11 / 60), []],
      ['ten minutes before', at(20 - 10 / 60), [[PHONE.endpoint, 'Parti alle 20']]],
      ['when it is time', at(20), [[PHONE.endpoint, 'È ora di partire']]],
      ['a little late, if the api was off', at(20 + 14 / 60), [[PHONE.endpoint, 'È ora di partire']]],
      ['later than that', at(20 + 15 / 60), []],
    ])('Then %s it is said, or not', async (_case, now, expected) => {
      expect.assertions(1);

      await service.sendDue(now);

      expect(sent()).toEqual(expected);
    });

    it('Then it is of use until one has surely gone, and wakes the phone', async () => {
      expect.assertions(3);

      await service.sendDue(at(20 - 10 / 60));

      expect(calendarService.agenda).toHaveBeenCalledExactlyOnceWith({
        from: '2027-01-04',
        to: '2027-01-06',
        timeZone: 'Europe/Rome',
      });
      expect(webPushIntegration.send).toHaveBeenCalledExactlyOnceWith(PHONE, expect.anything(), NOTICE_KEYS, {
        lastsMs: 25 * CONSTANTS.MINUTE_MS,
        urgency: 'high',
      });
      expect(noticeRepository.markTold).toHaveBeenCalledExactlyOnceWith(PHONE.endpoint, [dinnerKey]);
    });

    it.each([
      ['begins after it', 20.75],
      ['begins with it', 20.5],
      ['begins before it', 20.25],
    ])('Then each appointment is told once, and so is another one that %s', async (_case, start) => {
      expect.assertions(1);
      const show = {
        ...appointment('Spettacolo', start),
        where: THEATRE_ADDRESS,
        departure: { at: at(20), minutes: 5 },
      } as Appointment;
      const showKey = `${at(start).toISOString()} ${THEATRE_ADDRESS}`;
      agenda(dinner, show);
      const phones = [[], [goneKey, dinnerKey], [dinnerKey, showKey]].map((told, index) => ({
        endpoint: `https://web.push.apple.com/${index}`,
        time: null,
        departures: true,
        told,
      }));
      browsers(...phones);

      await service.sendDue(at(20));

      expect(vi.mocked(noticeRepository.markTold).mock.calls).toEqual([
        ['https://web.push.apple.com/0', [dinnerKey]],
        ['https://web.push.apple.com/1', [dinnerKey, showKey]],
      ]);
    });

    it.each([
      ['a whole day', wholeDay('Ferie')],
      ['one nobody knows how to get to', appointment('Telefonata', 20.5)],
      ['one that has begun', { ...dinner, start: at(20), departure: { at: at(19.9), minutes: 1 } } as Appointment],
    ])('Then there is nothing to say of %s', async (_case, one) => {
      expect.assertions(1);
      agenda(one);

      await service.sendDue(at(20));

      expect(sent()).toEqual([]);
    });

    it('Then who does not want it, or is nowhere, is told nothing, and the agenda is not read', async () => {
      expect.assertions(2);
      vi.mocked(placeService.list).mockResolvedValue({ current: null, recent: [] });
      await service.sendDue(at(20));
      vi.mocked(placeService.list).mockResolvedValue({ current: TOWN, recent: [] });
      browsers({ sentDay: '2027-01-04' });
      await service.sendDue(at(20));

      expect(calendarService.agenda).not.toHaveBeenCalled();
      expect(sent()).toEqual([]);
    });

    it('Then one that did not leave is taken back, to be tried again', async () => {
      expect.assertions(2);
      browsers({ time: null, departures: true, told: [goneKey] });
      vi.mocked(webPushIntegration.send).mockRejectedValueOnce(new ServiceUnavailableError('No answer'));
      const warn = vi.spyOn(logger, 'warn');

      await service.sendDue(at(20));

      expect(vi.mocked(noticeRepository.markTold).mock.calls).toEqual([
        [PHONE.endpoint, [dinnerKey]],
        [PHONE.endpoint, [goneKey]],
      ]);
      expect(warn).toHaveBeenCalledExactlyOnceWith('A notice did not leave', { reason: 'No answer' });
    });

    it('Then who wants both gets both, each when its time comes', async () => {
      expect.assertions(1);
      browsers({ time: '19:55', departures: true });

      await service.sendDue(at(20));

      expect(sent().map(([, title]) => title)).toEqual(
        expect.arrayContaining(['È ora di partire', expect.stringContaining('.')]),
      );
    });
  });
});
