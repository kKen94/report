import { describe, expect, it } from 'vitest';
import { CONSTANTS } from '@constants';
import { newsPageOf } from '@helpers';
import type { NewsPage } from '@models';
import { newsTileOf } from '../../app/helpers/news.helper';
import { NEWS } from '../mocks/news.mock';
import { atHourOf, sampleReport } from '../support/sample-report';

describe('Given the news of the day', () => {
  /**
   * @param count - how many stories there are.
   * @param words - how many words each says.
   * @returns the news.
   */
  const newsOf = (count: number, words: number): typeof NEWS => ({
    ...NEWS,
    stories: Array.from({ length: count }, (_, index) => ({
      ...NEWS.stories[0]!,
      id: String(index),
      title: 'Titolo',
      summary: Array.from({ length: words - 1 }, () => 'parola').join(' '),
    })),
  });

  /**
   * @param news - the news.
   * @param read - the stories read.
   * @param hour - the hour it is.
   * @returns the page.
   */
  const pageOf = (news: typeof NEWS | undefined, read: readonly string[] = [], hour = 10): NewsPage =>
    newsPageOf(sampleReport({ news }), read, atHourOf(hour));

  it.each([
    [1, 10, [], 'Una notizia, un minuto.'],
    [5, 10, [], 'Cinque notizie, un minuto.'],
    [5, 60, [], 'Cinque notizie, due minuti.'],
    [5, 160, [], 'Cinque notizie, quattro minuti.'],
    [5, 160, ['0'], 'Ne restano quattro, tre minuti.'],
    [5, 160, ['0', '1', '2', '4'], 'Ne resta una, un minuto.'],
    [5, 160, ['0', '1', '2', '3', '4'], 'Lette tutte. Ci vediamo domattina.'],
    [5, 160, ['di ieri'], 'Cinque notizie, quattro minuti.'],
    [1, 10, ['0'], 'Letta. Ci vediamo domattina.'],
  ])('Then of %i stories of %i words, with %j read, it says «%s»', (count, words, read, sentence) => {
    expect.assertions(1);

    const { lead, rest } = pageOf(newsOf(count, words), read).words;

    expect(`${lead} ${rest}`).toBe(sentence);
  });

  it('Then the list says which are read, when they were gathered, and that somebody chose them', () => {
    expect.assertions(4);

    const { list, read, empty } = pageOf(NEWS, ['libro']);

    expect(list?.stories.map(({ id, isRead }) => [id, isRead])).toEqual([
      ['film', false],
      ['libro', true],
      ['mostra', false],
    ]);
    expect(read).toEqual([false, true, false]);
    expect([list?.title, list?.note]).toEqual([
      'Scelte per te',
      'Raccolte alle\u00a06:01, tocca un titolo per il riassunto',
    ]);
    expect(empty).toBeUndefined();
  });

  it.each([
    ['the rule, when nobody can choose', NEWS.stories.slice(2), false, CONSTANTS.NEWS.RULE],
    ['nothing of it, when an assistant has not had a look yet', NEWS.stories.slice(2), true, undefined],
    ['nothing of it, once they have been chosen', NEWS.stories, false, undefined],
  ])('Then of how they are picked it says %s', (_case, stories, assistant, rule) => {
    expect.assertions(1);

    expect(newsPageOf(sampleReport({ news: { ...NEWS, stories }, assistant }), [], atHourOf(10)).list?.rule).toBe(rule);
  });

  it.each([
    ['one that somebody chose', NEWS.stories.slice(0, 1), 'Scelta per te', ', tocca il titolo per il riassunto'],
    ['one with its title alone', NEWS.stories.slice(2), 'Dai tuoi siti', ''],
  ])('Then with %s the list speaks of it alone', (_case, stories, title, hint) => {
    expect.assertions(1);

    const { list } = pageOf({ ...NEWS, stories });

    expect([list?.title, list?.note]).toEqual([title, `Raccolta alle\u00a06:01${hint}`]);
  });

  it('Then the ones nobody chose are only the ones of the sites, and the ones of yesterday say so', () => {
    expect.assertions(1);
    const news = { ...NEWS, stories: NEWS.stories.slice(1) };

    const { list } = pageOf(news, [], 24 + 5);

    expect([list?.title, list?.note]).toEqual([
      'Dai tuoi siti',
      'Raccolte ieri alle\u00a06:01, tocca un titolo per il riassunto',
    ]);
  });

  it.each([
    ['no site is connected', undefined, CONSTANTS.NEWS.NOT_CONNECTED, undefined],
    ['no site has answered yet', { stories: [] }, CONSTANTS.NEWS.WAITING, CONSTANTS.NEWS.WAITING_WHY],
    ['they have nothing new', { ...NEWS, stories: [] }, CONSTANTS.NEWS.NOTHING, CONSTANTS.NEWS.NOTHING_WHY],
  ])('Then when %s the page says it, and why, without a list', (_case, news, words, empty) => {
    expect.assertions(1);

    expect(pageOf(news)).toEqual({ words, read: [], list: undefined, empty });
  });

  it.each<[typeof NEWS | undefined, readonly string[], string]>([
    [undefined, [], 'Nessun sito collegato'],
    [NEWS, [], 'Tre notizie, un minuto'],
    [NEWS, NEWS.stories.map(({ id }) => id), 'Lette tutte. Ci vediamo domattina'],
  ])('Then the tile of the day says the same in a line', (news, read, line) => {
    expect.assertions(2);

    const tile = newsTileOf(sampleReport({ news }), read);

    expect(tile.line).toBe(line);
    expect(tile.read).toEqual((news?.stories ?? []).map(({ id }) => read.includes(id)));
  });
});
