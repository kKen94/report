import { beforeEach, describe, expect, it, vi } from 'vitest';
import { logger } from '@helpers';
import { webPushIntegration } from '@integrations';
import { BadRequestError, NotFoundError, type NoticeSubscription, ServiceUnavailableError } from '@models';
import { noticeRepository } from '@repositories';
import { NoticeService, placeService, reportService } from '@services';
import { sampleReport } from '../support/sample-report.ts';
import { TOWN, at } from '../support/sample-weather.ts';

const PHONE = { endpoint: 'https://web.push.apple.com/phone', p256dh: 'key', auth: 'secret' };
const KEYS = { publicKey: 'public', privateKey: 'private' };

// The repository, the makers' servers, the place and the report are replaced here, at the service's edge.
describe('Given the notice service', () => {
  const service = new NoticeService();

  beforeEach(() => {
    vi.spyOn(placeService, 'list').mockResolvedValue({ current: TOWN, recent: [] });
    vi.spyOn(noticeRepository, 'keys').mockImplementation(async make => Promise.resolve(make()));
    vi.spyOn(webPushIntegration, 'newKeys').mockReturnValue(KEYS);
    vi.spyOn(webPushIntegration, 'send').mockResolvedValue('sent');
    vi.spyOn(noticeRepository, 'save').mockResolvedValue();
    vi.spyOn(noticeRepository, 'remove').mockResolvedValue();
    vi.spyOn(noticeRepository, 'markSent').mockResolvedValue(true);
    vi.spyOn(reportService, 'write').mockResolvedValue(sampleReport());
  });

  it('Then the key it gives is the public one', async () => {
    expect.assertions(1);

    await expect(service.publicKey()).resolves.toBe('public');
  });

  describe('When a browser asks for the notice', () => {
    it.each([
      ['07:00', at(6.5), null],
      ['07:00', at(7), '2027-01-04'],
      ['07:00', at(9), '2027-01-04'],
    ])('Then at %s, asked at %o, it gets a first one now, and is kept', async (time, now, sentDay) => {
      expect.assertions(2);

      await service.subscribe(PHONE, time, now);

      expect(webPushIntegration.send).toHaveBeenCalledExactlyOnceWith(
        PHONE,
        expect.objectContaining({ notification: expect.objectContaining({ title: 'Avviso attivo' }) as unknown }),
        KEYS,
      );
      expect(noticeRepository.save).toHaveBeenCalledExactlyOnceWith({ ...PHONE, time, sentDay });
    });

    it.each([
      'https://10.0.0.10/push',
      'https://push.apple.com.example.com/x',
      'https://example.com/push.apple.com',
      'https://localhost/fcm.googleapis.com',
    ])('Then an address of nobody’s maker is refused, and never called: %s', async endpoint => {
      expect.assertions(3);

      await expect(service.subscribe({ ...PHONE, endpoint }, '07:00')).rejects.toBeInstanceOf(BadRequestError);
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

      await service.subscribe({ ...PHONE, endpoint }, '07:00');

      expect(noticeRepository.save).toHaveBeenCalledTimes(1);
    });

    it('Then nothing is kept when the first notice does not leave', async () => {
      expect.assertions(3);
      vi.mocked(webPushIntegration.send).mockResolvedValueOnce('gone');

      await expect(service.subscribe(PHONE, '07:00')).rejects.toBeInstanceOf(NotFoundError);

      vi.mocked(webPushIntegration.send).mockRejectedValueOnce(new ServiceUnavailableError('No answer'));

      await expect(service.subscribe(PHONE, '07:00')).rejects.toBeInstanceOf(ServiceUnavailableError);
      expect(noticeRepository.save).not.toHaveBeenCalled();
    });

    it('Then it is forgotten when it asks to stop', async () => {
      expect.assertions(1);

      await service.unsubscribe(PHONE.endpoint);

      expect(noticeRepository.remove).toHaveBeenCalledExactlyOnceWith(PHONE.endpoint);
    });
  });

  describe('When the time comes', () => {
    /** Makes the browsers the ones given. */
    const browsers = (...changes: Partial<NoticeSubscription>[]): void => {
      vi.spyOn(noticeRepository, 'list').mockResolvedValue(
        changes.map(change => ({ ...PHONE, time: '07:00', sentDay: '2027-01-03', ...change })),
      );
    };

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
      vi.mocked(placeService.list).mockResolvedValue({
        current: { ...TOWN, timeZone: 'Europe/Lisbon' },
        recent: [],
      });

      await service.sendDue(at(7));

      expect(webPushIntegration.send).not.toHaveBeenCalled();

      await service.sendDue(at(8));

      expect(webPushIntegration.send).toHaveBeenCalledTimes(1);
    });

    it('Then before any place is chosen it is the time in Rome', async () => {
      expect.assertions(1);
      browsers({});
      vi.mocked(placeService.list).mockResolvedValue({ current: null, recent: [] });

      await service.sendDue(at(7));

      expect(webPushIntegration.send).toHaveBeenCalledTimes(1);
    });

    it('Then just after midnight, what was due an hour before is of a day that is over', async () => {
      expect.assertions(1);
      browsers({ time: '00:10' }, { time: '23:50' });

      await service.sendDue(at(0.5));

      expect(vi.mocked(noticeRepository.markSent).mock.calls).toEqual([[PHONE.endpoint, '2027-01-04']]);
    });

    it('Then one that had it already, or that another look is sending, does not get it again', async () => {
      expect.assertions(1);
      browsers({ sentDay: '2027-01-04' }, {});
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
      expect(warn).toHaveBeenCalledExactlyOnceWith('The morning notice did not leave', { reason: 'No answer' });
    });

    it('Then with nobody to send it to, the report is not even written', async () => {
      expect.assertions(1);
      browsers();

      await service.sendDue();

      expect(reportService.write).not.toHaveBeenCalled();
    });
  });
});
