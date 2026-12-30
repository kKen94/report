import { describe, expect, it } from 'vitest';
import { CONSTANTS } from '@constants';
import { newsPageOf } from '@helpers';
import type { NewsPage, OpenShelf, Sentence, Story } from '@models';
import { newsTileOf } from '../../app/helpers/news.helper';
import { storiesOf } from '../../app/helpers/report.helper';
import { MONDAY } from '../mocks/day.mock';
import { BRIDGE, NEWS } from '../mocks/news.mock';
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
    [20, 40, [], 'Venti notizie, quattro minuti.'],
    [20, 40, ['0', '1', '2'], 'Ne restano diciassette, tre minuti.'],
    [1, 10, ['0'], 'Letta. Ci vediamo domattina.'],
  ])('Then of %i stories of %i words, with %j read, it says «%s»', (count, words, read, sentence) => {
    expect.assertions(1);

    const { lead, rest } = pageOf(newsOf(count, words), read).words;

    expect(`${lead} ${rest}`).toBe(sentence);
  });

  it('Then the list says which are read and which are saved, when they were gathered, and that somebody chose them', () => {
    expect.assertions(3);

    const { shelf, read } = newsPageOf(sampleReport({ news: NEWS, savedStories: ['mostra'] }), ['libro'], atHourOf(10));

    expect(shelf?.stories?.map(({ id, isRead, isSaved }) => [id, isRead, isSaved])).toEqual([
      ['film', false, false],
      ['libro', true, false],
      ['mostra', false, true],
    ]);
    expect(read).toEqual([false, true, false]);
    expect(shelf).toMatchObject({
      day: MONDAY,
      title: 'Oggi',
      savedCount: 1,
      note: 'Scelte per te alle\u00a06:01, tocca un titolo per il riassunto',
    });
  });

  it('Then each says what it is about, and when it came out unless it is of the day', () => {
    expect.assertions(2);
    const [film, ...others] = NEWS.stories;
    const { publishedAt: _publishedAt, ...older } = film!;

    const abouts = [NEWS, { ...NEWS, stories: [older, ...others] }].map(news =>
      pageOf(news).shelf?.stories?.map(({ about }) => about),
    );

    expect(abouts[0]).toEqual(['Cinema', 'Libri', 'Cinema, giovedì']);
    // A release before this one did not keep when it came out.
    expect(abouts[1]?.[0]).toBe('Cinema');
  });

  it('Then there is a row of the days that can be read, unless there is one alone', () => {
    expect.assertions(2);

    expect(pageOf(NEWS).shelf?.days).toEqual([
      { day: MONDAY, short: 'lun', number: '28', label: 'lunedì 28 dicembre' },
      { day: '2026-12-27', short: 'dom', number: '27', label: 'domenica 27 dicembre' },
      { day: '2026-12-24', short: 'gio', number: '24', label: 'giovedì 24 dicembre' },
    ]);
    expect(pageOf({ ...NEWS, earlier: [] }).shelf?.days).toEqual([]);
  });

  it.each([
    ['the rule, when nobody can choose', NEWS.stories.slice(2), false, CONSTANTS.NEWS.RULE],
    ['nothing of it, when an assistant has not had a look yet', NEWS.stories.slice(2), true, undefined],
    ['nothing of it, once they have been chosen', NEWS.stories, false, undefined],
    ['nothing of it, when there are none', [], false, undefined],
  ])('Then of how they are picked it says %s', (_case, stories, assistant, rule) => {
    expect.assertions(1);

    expect(newsPageOf(sampleReport({ news: { ...NEWS, stories }, assistant }), [], atHourOf(10)).shelf?.rule).toBe(
      rule,
    );
  });

  it.each([
    [
      'one that somebody chose',
      NEWS.stories.slice(0, 1),
      'Scelta per te alle\u00a06:01, tocca il titolo per il riassunto',
    ],
    ['one with its title alone', NEWS.stories.slice(2), 'Raccolta alle\u00a06:01'],
  ])('Then with %s the line over it speaks of it alone', (_case, stories, note) => {
    expect.assertions(1);

    expect(pageOf({ ...NEWS, stories }).shelf?.note).toBe(note);
  });

  it('Then until the sites are asked again the ones of the day before are there, and say so', () => {
    expect.assertions(1);

    const { shelf } = pageOf({ ...NEWS, stories: NEWS.stories.slice(1) }, [], 24 + 5);

    expect(shelf).toMatchObject({
      day: MONDAY,
      title: 'Ieri',
      note: 'Raccolte ieri alle\u00a06:01, tocca un titolo per il riassunto',
    });
  });

  it('Then without sites the page says it, and there is nothing to look at', () => {
    expect.assertions(1);

    expect(pageOf(undefined)).toEqual({ words: CONSTANTS.NEWS.NOT_CONNECTED, read: [], shelf: undefined });
  });

  it.each([
    ['no site has answered yet', { stories: [] }, CONSTANTS.NEWS.WAITING, CONSTANTS.NEWS.WAITING_WHY],
    ['they have nothing new', { ...NEWS, stories: [] }, CONSTANTS.NEWS.NOTHING, CONSTANTS.NEWS.NOTHING_WHY],
  ])('Then when %s the page says it, and why', (_case, news, words, empty) => {
    expect.assertions(2);

    const page = pageOf(news);

    expect(page).toMatchObject({ words, read: [] });
    expect(page.shelf).toMatchObject({ title: 'Oggi', note: undefined, stories: [], empty });
  });

  describe('When the person opens something else', () => {
    /**
     * @param name - what they open.
     * @param stories - the stories that arrived; nothing until some do.
     * @param change - what is different in what the api says of it.
     * @returns what they opened.
     */
    const opened = (name: string, stories?: Story[], change: Partial<OpenShelf['list']> = {}): OpenShelf => ({
      name,
      list: { value: stories, answered: stories !== undefined, loading: false, problem: undefined, ...change },
    });

    /**
     * @param shelf - what they open.
     * @param savedStories - the stories that are saved.
     * @returns the page.
     */
    const pageWith = (shelf: OpenShelf, savedStories: string[] = []): NewsPage =>
      newsPageOf(sampleReport({ news: NEWS, savedStories, assistant: false }), ['ponte'], atHourOf(10), shelf);

    it('Then a day gone by has its stories, and the top of the page stays the one of today', () => {
      expect.assertions(3);

      const { words, read, shelf } = pageWith(opened('2026-12-27', storiesOf([BRIDGE])));

      expect([words.lead, read]).toEqual(['Tre notizie,', [false, false, false]]);
      expect(shelf).toMatchObject({ day: '2026-12-27', title: 'Ieri', note: undefined, rule: undefined });
      // It came out on the Saturday, the day before the one it was to be read on.
      expect(shelf?.stories).toMatchObject([{ id: 'ponte', about: 'Case e città', isRead: true, isSaved: false }]);
    });

    it('Then until they arrive there are none, and never the ones of what was open before', () => {
      expect.assertions(2);

      expect(pageWith(opened('2026-12-24')).shelf).toMatchObject({ title: 'Giovedì 24 dicembre', stories: undefined });
      expect(
        pageWith(opened('2026-12-24', storiesOf([BRIDGE]), { answered: false, loading: true })).shelf?.stories,
      ).toBeUndefined();
    });

    it('Then the saved ones are of no day, and each says when it came out', () => {
      expect.assertions(2);
      const saved = [BRIDGE, ...NEWS.stories].map(({ id }) => id);

      const { shelf } = pageWith(opened(CONSTANTS.NEWS.SAVED, storiesOf([BRIDGE, ...NEWS.stories])), saved);

      expect(shelf).toMatchObject({ day: undefined, title: 'Salvate', note: CONSTANTS.NEWS.SAVED_NOTE, savedCount: 4 });
      expect(shelf?.stories?.map(({ about }) => about)).toEqual([
        'Case e città, sabato',
        'Cinema, ieri',
        'Libri, ieri',
        'Cinema, giovedì',
      ]);
    });

    it.each([
      ['stays until they leave, so it can be put back', false, ['ponte', 'film']],
      ['is not there when they come back, whatever the answer before said', true, ['film']],
    ])('Then one they take off the saved ones %s', (_case, loading, expected) => {
      expect.assertions(1);
      const stories = storiesOf([BRIDGE, NEWS.stories[0]!]);

      const { shelf } = pageWith(opened(CONSTANTS.NEWS.SAVED, stories, { loading }), ['film']);

      expect(shelf?.stories?.map(({ id }) => id)).toEqual(expected);
    });

    it.each([
      ['nothing', false],
      ['nothing, and asks again', true],
    ])('Then with none saved, when the api says %s, it says how to save one', (_case, loading) => {
      expect.assertions(1);

      expect(pageWith(opened(CONSTANTS.NEWS.SAVED, [], { loading })).shelf).toMatchObject({
        note: undefined,
        stories: [],
        empty: CONSTANTS.NEWS.NO_SAVED,
      });
    });

    it('Then it does not say there are none, while the one they have just saved is on its way', () => {
      expect.assertions(1);
      // The answer before has only one that they have taken off since.
      const list = opened(CONSTANTS.NEWS.SAVED, storiesOf([BRIDGE]), { loading: true });

      expect(pageWith(list, ['film']).shelf).toMatchObject({ savedCount: 1, note: undefined, stories: undefined });
    });
  });

  describe('and their tile', () => {
    it('Then it has the title of the first one, which is the main one of the day, and how many there are', () => {
      expect.assertions(1);

      expect(newsTileOf(sampleReport({ news: NEWS }), [])).toEqual({
        words: { lead: 'Torna in sala «Il faro»', rest: '' },
        details: ['Cinema, cinema.example', 'Tre notizie, un minuto'],
        story: 'film',
        read: [false, false, false],
      });
    });

    it('Then once that one is read it has the first of those left, and how many they are', () => {
      expect.assertions(1);

      expect(newsTileOf(sampleReport({ news: NEWS }), ['film'])).toEqual({
        words: { lead: 'Un inedito nel cassetto', rest: '' },
        details: ['Libri, libri.example', 'Ne restano due, un minuto'],
        story: 'libro',
        read: [true, false, false],
      });
    });

    it.each<[string, typeof NEWS | undefined, readonly string[], Sentence]>([
      ['there are no sites', undefined, [], CONSTANTS.NEWS.NOT_CONNECTED],
      ['nothing was gathered yet', { ...NEWS, gatheredAt: undefined, stories: [] }, [], CONSTANTS.NEWS.WAITING],
      ['the sites have nothing', { ...NEWS, stories: [] }, [], CONSTANTS.NEWS.NOTHING],
      ['they are all read', NEWS, NEWS.stories.map(({ id }) => id), CONSTANTS.NEWS.ALL_READ],
    ])('Then when %s it says that, and opens no story', (_case, news, read, words) => {
      expect.assertions(1);

      expect(newsTileOf(sampleReport({ news }), read)).toEqual({
        words,
        details: [],
        story: undefined,
        read: (news?.stories ?? []).map(() => true),
      });
    });
  });
});
