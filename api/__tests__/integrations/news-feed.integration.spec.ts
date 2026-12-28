import { type Mock, beforeEach, describe, expect, it, vi } from 'vitest';
import { CONSTANTS } from '@constants';
import { NewsFeedIntegration } from '@integrations';
import { ServiceUnavailableError } from '@models';
import { ATOM, BOOKS, CINEMA, HOME_PAGE, RSS } from '../mocks/news.mock.ts';

describe('Given a site to read', () => {
  let asked: Mock<typeof fetch>;

  /** Makes each address answer with a text; any other one does not exist. */
  const answer = (texts: Readonly<Record<string, string>>): void => {
    asked.mockImplementation(async url => {
      const text = texts[(url as URL).href];
      return Promise.resolve(new Response(text ?? 'Not Found', { status: text === undefined ? 404 : 200 }));
    });
  };

  /** The addresses it was asked at. */
  const addresses = (): string[] => asked.mock.calls.map(([url]) => (url as URL).href);

  beforeEach(() => {
    asked = vi.spyOn(globalThis, 'fetch');
  });

  it('Then the address of its feed is asked for once, and gives its stories', async () => {
    expect.assertions(3);
    answer({ [CINEMA.address]: RSS });

    await expect(new NewsFeedIntegration().stories(CINEMA)).resolves.toMatchObject([{ site: 'cinema.example' }]);
    expect(addresses()).toEqual([CINEMA.address]);
    expect(asked.mock.calls[0]?.[1]?.headers).toMatchObject({ Accept: CONSTANTS.FEEDS.ACCEPT });
  });

  it('Then the address of its page is enough: the page says where the feed is', async () => {
    expect.assertions(2);
    answer({ 'https://libri.example/': HOME_PAGE, 'https://libri.example/atom.xml': ATOM });

    await expect(new NewsFeedIntegration().stories(BOOKS)).resolves.toMatchObject([
      { title: 'Un inedito nel cassetto' },
    ]);
    expect(addresses()).toEqual(['https://libri.example/', 'https://libri.example/atom.xml']);
  });

  it('Then a feed too long for a small server is not read', async () => {
    expect.assertions(1);
    answer({ [CINEMA.address]: RSS.padEnd(CONSTANTS.FEEDS.MAX_BYTES + 1) });

    await expect(new NewsFeedIntegration().stories(CINEMA)).rejects.toThrow(
      'cinema.example answered with more than 5000000 bytes',
    );
  });

  it('Then a feed on a machine of the home, which its page names, is not asked for', async () => {
    expect.assertions(2);
    answer({ 'https://libri.example/': HOME_PAGE.replace('/atom.xml', 'https://192.168.1.50/atom.xml') });

    await expect(new NewsFeedIntegration().stories(BOOKS)).rejects.toThrow(
      'libri.example sends the api to an address it may not call',
    );
    expect(addresses()).toEqual(['https://libri.example/']);
  });

  it('Then one that would take all the memory is not read', async () => {
    expect.assertions(2);
    const { MAX_MARKS } = CONSTANTS.FEEDS;
    const stories = vi.fn<() => Promise<unknown>>(async () => new NewsFeedIntegration().stories(CINEMA));
    answer({ [CINEMA.address]: `<rss>${'<a/>'.repeat(MAX_MARKS - 2)}</rss>` });

    await expect(stories()).rejects.toThrow('cinema.example answered with more than 200000 tags');

    answer({ [CINEMA.address]: `<rss>${'&amp;'.repeat(MAX_MARKS - 1)}</rss>` });

    await expect(stories()).rejects.toThrow('cinema.example answered with more than 200000 tags');
  });

  it('Then one that would hold the api for minutes is left', async () => {
    expect.assertions(1);
    const depth = CONSTANTS.FEEDS.MAX_MARKS / 2 - 10;
    answer({ [CINEMA.address]: `<rss>${'<a>'.repeat(depth)}${'</b>'.repeat(depth)}` });

    await expect(new NewsFeedIntegration(50).stories(CINEMA)).rejects.toThrow(
      'cinema.example cannot be read (Script execution timed out after 50ms)',
    );
  });

  it.each([
    ['that is not there', {}, 'libri.example answered with an error (status 404)'],
    ['without a feed', { 'https://libri.example/': '<p>Ciao</p>' }, 'libri.example has no feed the api can read'],
    [
      'whose feed is a page too',
      { 'https://libri.example/': HOME_PAGE, 'https://libri.example/atom.xml': HOME_PAGE },
      'libri.example has no feed the api can read',
    ],
    [
      'whose stories say too little',
      { 'https://libri.example/': '<rss><item><title>Senza data</title></item></rss>' },
      'libri.example has no story with a title, a date and a link',
    ],
  ])('Then one %s is told by its name', async (_case, texts: Record<string, string>, message) => {
    expect.assertions(2);
    answer(texts);
    const asking = new NewsFeedIntegration().stories(BOOKS);

    await expect(asking).rejects.toBeInstanceOf(ServiceUnavailableError);
    await expect(asking).rejects.toThrow(message);
  });
});
