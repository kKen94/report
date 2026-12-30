import { describe, expect, it } from 'vitest';
import { CONSTANTS } from '@constants';
import { choiceOf, choiceProblems, gatheredOf, wantedOf } from '@helpers';
import type { Story } from '@models';
import { BOOK, FILM } from '../mocks/news.mock.ts';
import { at } from '../support/sample-weather.ts';

/**
 * @param id - its id, which is its title and its address too.
 * @param hour - when it came out, in hours from the first midnight of the samples.
 * @param changes - what is not the usual.
 * @returns a story.
 */
function story(id: string, hour = 0, changes: Partial<Story> = {}): Story {
  return {
    ...FILM,
    id,
    title: id,
    link: `https://cinema.example/${id}`,
    publishedAt: at(hour).toISOString(),
    ...changes,
  };
}

/**
 * @param count - how many there are.
 * @param name - what their ids begin with, and then their number.
 * @param hour - when they came out.
 * @param changes - what is not the usual.
 * @returns some stories of the same moment.
 */
function several(count: number, name: string, hour: number, changes: Partial<Story> = {}): Story[] {
  return Array.from({ length: count }, (_, index) => story(`${name} ${index}`, hour, changes));
}

/**
 * @param stories - some stories.
 * @returns their ids.
 */
function idsOf(stories: readonly { id: string }[]): string[] {
  return stories.map(({ id }) => id);
}

describe('Given what the person does not care about', () => {
  it.each([
    ['a word of the title', { title: 'La scherma torna in piazza' }],
    ['one in capital letters', { title: 'SCHERMA, i risultati' }],
    ['one that begins so', { title: 'Tre schermaglie e un duello' }],
    ['one after an apostrophe', { title: 'L’Éperon d’oro' }],
    ['a word of what the site says', { text: 'Dopo il cinema, la scherma.' }],
    ['the two words of one', { title: 'Il calcio – mercato di gennaio' }],
  ])('Then a story with %s is left out', (_case, changes) => {
    expect.assertions(1);

    expect(wantedOf([story('film', 0, changes)], ['Scherma', 'eperon', 'calcio mercato'])).toEqual([]);
  });

  it.each([
    ['has the letters inside a word', { title: 'Uno schermo nuovo e un parascherma' }],
    ['has one of the two words', { title: 'Un calcio al pallone', text: 'Il mercato è chiuso.' }],
    ['has nothing but its title', { title: 'Il faro', text: null }],
    ['has no word at all', { title: '«…»', text: null }],
  ])('Then one that %s stays', (_case, changes) => {
    expect.assertions(1);
    const stays = story('film', 0, changes);

    expect(wantedOf([stays], ['Scherma', 'calcio mercato'])).toEqual([stays]);
  });

  it('Then without words every story stays', () => {
    expect.assertions(1);

    expect(wantedOf([FILM, BOOK], [])).toEqual([FILM, BOOK]);
  });
});

describe('Given what the sites had in the morning', () => {
  it('Then the stories of all are together, the newest first, without the ones of more than a week ago', () => {
    expect.assertions(1);
    const week = 6 - 7 * 24;
    const [cinema, books] = [
      [story('film', 5), story('vecchio', week - 0.1), story('di una settimana', week)],
      [story('libro', 5.5), story('mostra', -3)],
    ];

    expect(idsOf(gatheredOf([cinema, books], [], at(6)))).toEqual(['libro', 'film', 'mostra', 'di una settimana']);
  });

  it('Then a topic with a page of new ones has nothing older, and what says only its day is new the day after', () => {
    expect.assertions(1);
    const sites = ['uno', 'due'].map(site => several(CONSTANTS.NEWS.MOST / 2, site, 5));
    // The day of a story without an hour is a midnight: here or in Greenwich.
    const days = ['2027-01-03', 'Sun, 03 Jan 2027 00:00:00 +0100'].map((written, index) =>
      story(`giorno ${index}`, 0, { publishedAt: new Date(written).toISOString() }),
    );

    expect(idsOf(gatheredOf([...sites, days, [story('vecchio', -26.1)]], [], at(6)))).toEqual([
      ...idsOf(sites.flat()),
      'giorno 0',
      'giorno 1',
    ]);
  });

  it('Then a topic with little of it has the ones of its week too, until they are a page', () => {
    expect.assertions(2);
    const { MOST } = CONSTANTS.NEWS;
    const older = [several(MOST / 2, 'uno', -48), several(MOST / 2, 'due', -72)];
    const books = several(3, 'libro', -96, { topic: BOOK.topic });

    const gathered = gatheredOf([several(3, 'film', 5), ...older, books], [], at(6));

    expect(idsOf(gathered.filter(({ topic }) => topic === FILM.topic))).toEqual([
      ...['film 0', 'film 1', 'film 2'],
      ...idsOf(older.flat()).slice(0, MOST - 3),
    ]);
    expect(idsOf(gathered.filter(({ topic }) => topic === BOOK.topic))).toEqual(idsOf(books));
  });

  it('Then the ones that were to read on another day are not given again, and leave their place', () => {
    expect.assertions(1);
    const many = Array.from({ length: CONSTANTS.NEWS.PER_SITE + 1 }, (_, index) => story(`film ${index}`, 5));

    expect(idsOf(gatheredOf([many], ['film 0', 'film 2'], at(6)))).toEqual(
      idsOf(many).filter(id => id !== 'film 0' && id !== 'film 2'),
    );
  });

  it('Then one that says it is of later came out now', () => {
    expect.assertions(1);

    expect(gatheredOf([[story('film', 7)]], [], at(6))[0]?.publishedAt).toBe(at(6).toISOString());
  });

  it('Then the same story is there once, and the one of another with the same title too', () => {
    expect.assertions(1);
    const [first, second] = [
      [story('film', 5), story('uguale', 4, { title: 'Il FARO' })],
      [story('film', 3), story('altro', 3, { title: 'Il faro' }), story('libro', 2)],
    ];

    expect(idsOf(gatheredOf([first, second], [], at(6)))).toEqual(['film', 'uguale', 'libro']);
  });

  it('Then of a site that writes a lot there are only the newest ones, and it does not push the others out', () => {
    expect.assertions(1);
    const { PER_SITE } = CONSTANTS.NEWS;
    const many = Array.from({ length: PER_SITE + 1 }, (_, index) => story(`film ${index}`, index / 10));

    expect(idsOf(gatheredOf([many, [story('libro', -10)]], [], at(6)))).toEqual([
      ...idsOf(many.slice(1).reverse()),
      'libro',
    ]);
  });
});

describe('Given the stories to read, when nobody has chosen them', () => {
  const book = (id: string, changes: Partial<Story> = {}): Story =>
    story(id, 0, { topic: BOOK.topic, site: BOOK.site, ...changes });
  const topics = [FILM.topic, BOOK.topic];

  it('Then there is one for each topic in turn, in the order of the sites', () => {
    expect.assertions(1);
    const stories = [book('b1'), book('b2'), story('f1'), story('f2'), story('f3')];

    expect(choiceOf(stories, topics, at(6))).toEqual(
      ['f1', 'b1', 'f2', 'b2', 'f3'].map(id => ({ id, summary: null, why: null })),
    );
  });

  it('Then they are twenty at most, whatever the topics have', () => {
    expect.assertions(1);
    const stories = Array.from({ length: 12 }, (_, index) => [story(`f${index}`), book(`b${index}`)]).flat();

    expect(idsOf(choiceOf(stories, topics, at(6)))).toEqual(idsOf(stories.slice(0, 20)));
  });

  it('Then a topic with nothing new has its turns all the same, with what is left of its week', () => {
    expect.assertions(1);
    const older = { publishedAt: at(-48).toISOString() };
    const stories = [...several(20, 'film', 5), book('b1', older), book('b2', older)];

    expect(idsOf(choiceOf(stories, topics, at(6)))).toEqual([
      ...['film 0', 'b1', 'film 1', 'b2'],
      ...idsOf(stories.slice(2, 18)),
    ]);
  });

  it('Then what is new comes before what is left of the week, also from a site that has given more', () => {
    expect.assertions(1);
    const stories = [story('f1', 5), story('f2', 4), story('s1', -48, { site: 'sala.example' })];

    expect(idsOf(choiceOf(stories, topics, at(6)))).toEqual(['f1', 'f2', 's1']);
  });

  it.each([
    ['one topic has little', [book('b1'), story('f1'), story('f2'), story('f3')], ['f1', 'b1', 'f2', 'f3']],
    ['one topic has nothing', [book('b1'), book('b2')], ['b1', 'b2']],
    ['nobody has anything', [], []],
    ['a story is of a topic that is no more', [story('f1', 0, { topic: 'Teatro' }), story('f2')], ['f2']],
  ])('Then when %s they are what there is', (_case, stories, ids) => {
    expect.assertions(1);

    expect(idsOf(choiceOf(stories, topics, at(6)))).toEqual(ids);
  });

  it('Then the one that other sites tell too goes first, and the others keep their order', () => {
    expect.assertions(1);
    const stories = [
      story('f1', 0, { title: 'Chiude la sala Aurora' }),
      story('f2', 0, { title: 'Un orso bianco vince il festival di Borgo' }),
      book('b1', { title: 'Il festival di Borgo va a un orso bianco' }),
    ];

    expect(idsOf(choiceOf(stories, topics, at(6)))).toEqual(['b1', 'f1', 'f2']);
  });

  it('Then of two sites about the same thing they come from both', () => {
    expect.assertions(1);
    const other = { site: 'sala.example' };
    const stories = [story('f1'), story('f2'), story('s1', 0, other), story('s2', 0, other)];

    expect(idsOf(choiceOf(stories, topics, at(6)))).toEqual(['f1', 's1', 'f2', 's2']);
  });
});

describe('Given the stories somebody chooses', () => {
  const stories = [FILM, BOOK];
  const choice = { id: FILM.id, summary: null, why: null };

  it('Then the ones of the day are fine, as long as they may be', () => {
    expect.assertions(1);
    const { SUMMARY_LENGTH, WHY_LENGTH } = CONSTANTS.NEWS;
    const full = { id: BOOK.id, summary: 'a'.repeat(SUMMARY_LENGTH), why: 'a'.repeat(WHY_LENGTH) };

    expect(choiceProblems([choice, full], stories)).toEqual([]);
  });

  it.each([
    [[], 'stories', 'are 0: choose from 1 to 20'],
    [[{ ...choice, id: 'nessuna' }], 'stories.0.id', 'is "nessuna", which is not one of the stories of the day'],
    [[choice, choice], 'stories.1.id', `is "${FILM.id}", which is there twice`],
    [[{ ...choice, summary: '' }], 'stories.0.summary', 'is blank: write it, or leave it out'],
    [[{ ...choice, why: '' }], 'stories.0.why', 'is blank: write it, or leave it out'],
    [[{ ...choice, summary: 'a'.repeat(601) }], 'stories.0.summary', 'has 601 characters: 600 is the most'],
    [[{ ...choice, why: 'a'.repeat(151) }], 'stories.0.why', 'has 151 characters: 150 is the most'],
  ])('Then %j is refused: %s %s', (chosen, field, problem) => {
    expect.assertions(1);

    expect(choiceProblems(chosen, stories)).toEqual([{ field, problem }]);
  });

  it('Then twenty are fine, and more are too many', () => {
    expect.assertions(2);
    const many = several(21, 'film', 0);
    const chosen = many.map(({ id }) => ({ ...choice, id }));

    expect(choiceProblems(chosen.slice(1), many)).toEqual([]);
    expect(choiceProblems(chosen, many)).toEqual([{ field: 'stories', problem: 'are 21: choose from 1 to 20' }]);
  });
});
