import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { deps, initDeps } from '@deps';
import { logger } from '@helpers';
import { newsFeedIntegration } from '@integrations';
import {
  BadRequestError,
  type Deps,
  type NewsDay,
  type NewsSite,
  NotFoundError,
  ServiceUnavailableError,
} from '@models';
import { newsRepository } from '@repositories';
import { NewsService, placeService } from '@services';
import { BOOK, BOOKS, BOOK_TO_READ, CINEMA, FILM, FILM_TO_READ, NEWS_DAY } from '../mocks/news.mock.ts';
import { at } from '../support/sample-weather.ts';

// The sites and the repository are replaced here, at the service's edge.
describe('Given the news service', () => {
  const service = new NewsService();
  let bound: Deps;

  /** Writes the sites to read. */
  const reading = (...sites: NewsSite[]): void => {
    initDeps({ ...bound, environment: { ...bound.environment, news: { sites, unwanted: [] } } });
  };

  /** Writes the same two sites, and what is not wanted of them. */
  const leavingOut = (...unwanted: string[]): void => {
    initDeps({ ...bound, environment: { ...bound.environment, news: { sites: [CINEMA, BOOKS], unwanted } } });
  };

  /** The news that were kept, each time. */
  const kept = (): NewsDay[] => vi.mocked(newsRepository.save).mock.calls.map(([news]) => news);

  beforeEach(() => {
    bound = deps();
    reading(CINEMA, BOOKS);
    vi.spyOn(newsFeedIntegration, 'stories').mockImplementation(async site =>
      Promise.resolve(site === CINEMA ? [FILM] : [BOOK]),
    );
    vi.spyOn(newsRepository, 'last').mockResolvedValue(NEWS_DAY);
    vi.spyOn(newsRepository, 'has').mockResolvedValue(false);
    vi.spyOn(newsRepository, 'before').mockResolvedValue(['2027-01-03']);
    vi.spyOn(newsRepository, 'chosenBesides').mockResolvedValue([]);
    vi.spyOn(newsRepository, 'save').mockResolvedValue();
    vi.spyOn(newsRepository, 'choose').mockResolvedValue();
    vi.spyOn(newsRepository, 'forgetBefore').mockResolvedValue();
    vi.spyOn(placeService, 'timeZone').mockResolvedValue('Europe/Rome');
  });

  afterEach(() => {
    initDeps(bound);
  });

  describe('When the report asks for them', () => {
    it('Then they are the ones to read, in order, each with the words of the assistant or of its site', async () => {
      expect.assertions(2);

      await expect(service.read('Europe/Rome', at(9))).resolves.toEqual({
        day: '2027-01-04',
        gatheredAt: NEWS_DAY.gatheredAt,
        stories: [BOOK_TO_READ, FILM_TO_READ],
        earlier: ['2027-01-03'],
      });
      expect(newsRepository.before).toHaveBeenCalledExactlyOnceWith('2027-01-04');
    });

    it('Then until the sites are asked there are none', async () => {
      expect.assertions(1);
      vi.mocked(newsRepository.last).mockResolvedValue(null);

      await expect(service.read('Europe/Rome')).resolves.toEqual({
        day: null,
        gatheredAt: null,
        stories: [],
        earlier: [],
      });
    });

    it.each([
      ['with nothing new it is known until the next day begins', [], at(24 + 5.99), 'Europe/Rome', true],
      ['with nothing new it is not of the next day, until a site answers', [], at(24 + 6), 'Europe/Rome', false],
      ['with nothing new the hour is the one of the place', [], at(24 - 2), 'Asia/Tokyo', false],
      ['with some stories it stays until a site answers', NEWS_DAY.chosen, at(48), 'Europe/Rome', true],
    ])('Then a day %s', async (_case, chosen, now, timeZone, isKnown) => {
      expect.assertions(2);
      vi.mocked(newsRepository.last).mockResolvedValue({ ...NEWS_DAY, chosen });

      const news = await service.read(timeZone, now);

      expect([news?.day, news?.gatheredAt]).toEqual(isKnown ? [NEWS_DAY.day, NEWS_DAY.gatheredAt] : [null, null]);
      expect([news?.stories.length, news?.earlier]).toEqual([chosen.length, ['2027-01-03']]);
    });

    it('Then without sites there is nothing to say, not even of the days they were there', async () => {
      expect.assertions(1);
      reading();

      await expect(service.read('Europe/Rome')).resolves.toBeNull();
    });
  });

  describe('When a day gone by is asked for', () => {
    it('Then it has the stories there were to read then', async () => {
      expect.assertions(2);
      vi.spyOn(newsRepository, 'on').mockResolvedValue(NEWS_DAY);

      await expect(service.on('2027-01-04')).resolves.toEqual([BOOK_TO_READ, FILM_TO_READ]);
      expect(newsRepository.on).toHaveBeenCalledExactlyOnceWith('2027-01-04');
    });

    it.each([
      ['there is no such day any more', '2026-12-01', null],
      ['nobody had anything', '2027-01-04', { ...NEWS_DAY, chosen: [] }],
    ])('Then when %s it is told so', async (_case, day, news) => {
      expect.assertions(2);
      vi.spyOn(newsRepository, 'on').mockResolvedValue(news);

      const asking = service.on(day);

      await expect(asking).rejects.toBeInstanceOf(NotFoundError);
      await expect(asking).rejects.toThrow(`There are no news of ${day}`);
    });

    it.each(['ieri', '2027-02-30'])('Then of %s, which is not a day, the database is not asked', async day => {
      expect.assertions(2);
      const on = vi.spyOn(newsRepository, 'on');

      await expect(service.on(day)).rejects.toBeInstanceOf(NotFoundError);
      expect(on).not.toHaveBeenCalled();
    });
  });

  describe('When a story is looked for', () => {
    it('Then it is as the person has it to read', async () => {
      expect.assertions(2);
      vi.spyOn(newsRepository, 'withStory').mockResolvedValue(NEWS_DAY);

      await expect(service.find(BOOK.id)).resolves.toEqual(BOOK_TO_READ);
      expect(newsRepository.withStory).toHaveBeenCalledExactlyOnceWith(BOOK.id);
    });

    it('Then one that is not to read any more has what its site says', async () => {
      expect.assertions(1);
      vi.spyOn(newsRepository, 'withStory').mockResolvedValue({ ...NEWS_DAY, chosen: [] });

      await expect(service.find(BOOK.id)).resolves.toEqual({ ...BOOK_TO_READ, summary: null, why: null });
    });

    it('Then one that no day has is not there', async () => {
      expect.assertions(1);
      vi.spyOn(newsRepository, 'withStory').mockResolvedValue(null);

      await expect(service.find('nessuna')).resolves.toBeNull();
    });
  });

  describe('When the assistant chooses them', () => {
    it('Then it reads every story of the day', async () => {
      expect.assertions(1);

      await expect(service.list()).resolves.toBe(NEWS_DAY);
    });

    it('Then its choice takes the place of the one there was, without the spaces around', async () => {
      expect.assertions(2);
      const choice = [
        { id: FILM.id, summary: ' Torna in 40 sale. ', why: ' ti piace il cinema ' },
        { id: BOOK.id, summary: null, why: null },
      ];

      await expect(service.choose(choice, at(7))).resolves.toMatchObject([
        { title: FILM.title, summary: 'Torna in 40 sale.', why: 'ti piace il cinema' },
        { title: BOOK.title, why: null },
      ]);
      expect(newsRepository.choose).toHaveBeenCalledExactlyOnceWith('2027-01-04', [
        { id: FILM.id, summary: 'Torna in 40 sale.', why: 'ti piace il cinema' },
        { id: BOOK.id, summary: null, why: null },
      ]);
    });

    it('Then one that breaks a rule is refused, with every problem, and nothing changes', async () => {
      expect.assertions(3);
      const choice = [
        { id: 'nessuna', summary: null, why: null },
        { id: FILM.id, summary: '  ', why: null },
      ];

      await expect(service.choose(choice, at(7))).rejects.toBeInstanceOf(BadRequestError);
      await expect(service.choose(choice, at(7))).rejects.toThrow(
        'stories.0.id is "nessuna", which is not one of the stories of the day; stories.1.summary is blank',
      );
      expect(newsRepository.choose).not.toHaveBeenCalled();
    });

    it.each([
      ['until its last minute', at(23.98), 'Europe/Rome'],
      ['also by who has just come from further east, where it is still the day before', at(3), 'America/New_York'],
    ])('Then the ones of the day are chosen %s', async (_case, now, timeZone) => {
      expect.assertions(1);
      vi.mocked(placeService.timeZone).mockResolvedValue(timeZone);

      await service.choose([{ id: FILM.id, summary: null, why: null }], now);

      expect(newsRepository.choose).toHaveBeenCalledTimes(1);
    });

    it.each([
      ['after midnight', at(24), 'Europe/Rome'],
      ['before six in the morning', at(29.5), 'Europe/Rome'],
      ['there where it is the day after already', at(20), 'Asia/Tokyo'],
    ])('Then %s the ones of the day before are not: the choice would go with them', async (_case, now, timeZone) => {
      expect.assertions(3);
      vi.mocked(placeService.timeZone).mockResolvedValue(timeZone);

      const choosing = service.choose([{ id: FILM.id, summary: null, why: null }], now);

      await expect(choosing).rejects.toBeInstanceOf(BadRequestError);
      await expect(choosing).rejects.toThrow(
        `These are the news of 2027-01-04, and the ones of today take their place. The sites are asked from 6:00 on, ${timeZone} time`,
      );
      expect(newsRepository.choose).not.toHaveBeenCalled();
    });

    it.each([
      ['there are no sites', [], NEWS_DAY],
      ['nobody has asked them yet', [CINEMA], null],
    ])('Then when %s it is told so', async (_case, sites, last) => {
      expect.assertions(2);
      reading(...sites);
      vi.mocked(newsRepository.last).mockResolvedValue(last);

      await expect(service.list()).rejects.toBeInstanceOf(NotFoundError);
      await expect(service.choose([])).rejects.toThrow('There are no news');
    });
  });

  describe('When they are to be gathered', () => {
    it('Then each site is asked, and a few stories are picked, one for each topic', async () => {
      expect.assertions(4);

      await expect(service.refresh('Europe/Rome', at(6.5))).resolves.toBe(true);
      expect(vi.mocked(newsFeedIntegration.stories).mock.calls).toEqual([[CINEMA], [BOOKS]]);
      expect(kept()).toEqual([
        {
          day: '2027-01-04',
          gatheredAt: at(6.5),
          sites: expect.stringMatching(/^[\da-f]{64}$/) as string,
          stories: [FILM, BOOK],
          chosen: [FILM, BOOK].map(({ id }) => ({ id, summary: null, why: null })),
        },
      ]);
      // Two weeks, besides the day.
      expect(newsRepository.forgetBefore).toHaveBeenCalledExactlyOnceWith('2026-12-21');
    });

    it('Then one that was to read on another day is not there again, for the rules nor for the assistant', async () => {
      expect.assertions(3);
      vi.mocked(newsRepository.chosenBesides).mockResolvedValue([FILM.id]);

      await service.refresh('Europe/Rome', at(6.5));

      expect(kept()[0]?.stories).toEqual([BOOK]);
      expect(kept()[0]?.chosen.map(({ id }) => id)).toEqual([BOOK.id]);
      expect(newsRepository.chosenBesides).toHaveBeenCalledExactlyOnceWith('2027-01-04');
    });

    it('Then a topic with nothing new has what is left of its week, after what is new', async () => {
      expect.assertions(1);
      const older = { ...FILM, publishedAt: at(-72).toISOString() };
      vi.mocked(newsFeedIntegration.stories).mockImplementation(async site =>
        Promise.resolve(site === CINEMA ? [older] : [BOOK]),
      );

      await service.refresh('Europe/Rome', at(6.5));

      expect(kept()[0]).toMatchObject({ stories: [BOOK, older], chosen: [{ id: FILM.id }, { id: BOOK.id }] });
    });

    it.each([
      ['before six it is still the day before', at(5.99), 'Europe/Rome', '2027-01-03'],
      ['from six on it is the day', at(6), 'Europe/Rome', '2027-01-04'],
      ['the hour is the one of the place', at(6), 'Asia/Tokyo', '2027-01-04'],
      ['far ahead it is the day after already', at(22), 'Asia/Tokyo', '2027-01-05'],
      ['on a day an hour shorter it begins at six too', new Date('2027-03-28T04:00:00Z'), 'Europe/Rome', '2027-03-28'],
    ])('Then %s', async (_case, now, timeZone, day) => {
      expect.assertions(1);

      await service.refresh(timeZone, now);

      expect(vi.mocked(newsRepository.has).mock.calls.map(([asked]) => asked)).toEqual([day]);
    });

    it('Then what the person does not care about is not there, neither for the rules nor for the assistant', async () => {
      expect.assertions(2);
      leavingOut(FILM.title);

      await service.refresh('Europe/Rome', at(6.5));

      expect(kept()[0]?.stories).toEqual([BOOK]);
      expect(kept()[0]?.chosen.map(({ id }) => id)).toEqual([BOOK.id]);
    });

    it('Then the ones that are there are not gathered again, unless the sites are others, or the words', async () => {
      expect.assertions(4);
      vi.mocked(newsRepository.has).mockResolvedValue(true);

      await expect(service.refresh('Europe/Rome', at(9))).resolves.toBe(true);
      expect(newsFeedIntegration.stories).not.toHaveBeenCalled();

      reading(BOOKS, CINEMA);
      await service.refresh('Europe/Rome', at(9));
      leavingOut('scherma');
      await service.refresh('Europe/Rome', at(9));
      const digests = vi.mocked(newsRepository.has).mock.calls.map(([, sites]) => sites);

      expect(digests[0]).toMatch(/^[\da-f]{64}$/);
      expect(new Set(digests).size).toBe(3);
    });

    it('Then a site that does not answer is left out, and the log says which', async () => {
      expect.assertions(3);
      const warn = vi.spyOn(logger, 'warn');
      vi.mocked(newsFeedIntegration.stories).mockImplementation(async site => {
        if (site === CINEMA) throw new ServiceUnavailableError('cinema.example does not answer (ENOTFOUND)');
        return Promise.resolve([BOOK]);
      });

      await expect(service.refresh('Europe/Rome', at(6.5))).resolves.toBe(true);
      expect(kept()[0]?.stories).toEqual([BOOK]);
      expect(warn).toHaveBeenCalledExactlyOnceWith('A site was not read for the news', {
        reason: 'cinema.example does not answer (ENOTFOUND)',
      });
    });

    it('Then when nobody answers they are to be asked again, and the day before stays', async () => {
      expect.assertions(3);
      vi.mocked(newsFeedIntegration.stories).mockRejectedValue(new ServiceUnavailableError('No network'));

      await expect(service.refresh('Europe/Rome', at(6.5))).resolves.toBe(false);
      expect(newsRepository.save).not.toHaveBeenCalled();
      expect(newsRepository.forgetBefore).not.toHaveBeenCalled();
    });

    it('Then without sites nobody is asked', async () => {
      expect.assertions(2);
      reading();

      await expect(service.refresh('Europe/Rome')).resolves.toBe(true);
      expect(newsRepository.has).not.toHaveBeenCalled();
    });
  });
});
