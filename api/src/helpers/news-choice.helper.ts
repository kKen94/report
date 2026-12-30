import { CONSTANTS } from '@constants';
import type { FieldProblem, Story, StoryChoice } from '@models';
import { blankProblems, lengthProblems } from './field-problems.helper.ts';
import { plainWordsOf } from './plain-words.helper.ts';
import { topStoryOf } from './top-story.helper.ts';
import { addDays, dayAt, hourAt } from './zoned-time.helper.ts';

/**
 * @param now - a moment.
 * @param timeZone - the zone of the place.
 * @returns the day whose news are read then, as `YYYY-MM-DD`: until its first hour, the one before.
 */
export function newsDayAt(now: Date, timeZone: string): string {
  const today = dayAt(now, timeZone);
  return hourAt(now, timeZone) < CONSTANTS.NEWS.FIRST_HOUR ? addDays(today, -1) : today;
}

/**
 * Leaves out the stories of what the person does not care about.
 *
 * @param stories - some stories.
 * @param unwanted - the words that say it: `sail` leaves out `Sails` and `sailing` too.
 * @returns the ones without a word that begins with one of them, in the title and in what the site says.
 */
export function wantedOf(stories: readonly Story[], unwanted: readonly string[]): Story[] {
  const beginnings = unwanted.map(words => plainOf(words));
  return stories.filter(({ title, text }) => {
    const words = plainOf(`${title} ${text ?? ''}`);
    return !beginnings.some(beginning => words.includes(beginning));
  });
}

/**
 * Puts together what the sites have, for one day: what came out since the one before and, where a topic has less than a
 * page of it, what came out in the last week and was never among the stories to read.
 *
 * @param answers - the stories of each site, in the order the person wrote the sites.
 * @param past - the ids of the stories to read of the days before, which are not given again.
 * @param now - the moment the sites were asked at.
 * @returns the stories, the newest first, each once; of a site that writes a lot, only the newest.
 */
export function gatheredOf(answers: readonly (readonly Story[])[], past: readonly string[], now: Date): Story[] {
  const { MOST, PER_SITE, RECENT_MS } = CONSTANTS.NEWS;
  const since = new Date(now.getTime() - RECENT_MS).toISOString();
  const recent = answers.flatMap(stories =>
    stories
      // Some sites write the hour of their own clock as if it were of Greenwich: a story of later is of now.
      .map(story => ({ ...story, publishedAt: earliest(story.publishedAt, now.toISOString()) }))
      .filter(({ id, publishedAt }) => publishedAt >= since && !past.includes(id))
      .sort(newestFirst)
      .slice(0, PER_SITE),
  );
  const seen = new Set<string>();
  const each = recent.sort(newestFirst).filter(({ id, title }) => {
    // Two sites of the same newsroom give the same story, each at an address of its own.
    const isThere = seen.has(id) || seen.has(title.toLocaleLowerCase(CONSTANTS.LOCALE));
    seen.add(id).add(title.toLocaleLowerCase(CONSTANTS.LOCALE));
    return !isThere;
  });
  return each.filter(
    (story, index) =>
      isFresh(story, now) || each.slice(0, index).filter(({ topic }) => topic === story.topic).length < MOST,
  );
}

/**
 * Picks the few stories to read, until somebody does it better: one for each topic in turn, the newest, from the site
 * that has given the fewest. A topic that is silent, as on a holiday, has what is left of its week: its turns do not go
 * to the others as long as there is some. The one the most sites tell goes first, before any turn.
 *
 * @param stories - the stories of the day, the newest first.
 * @param topics - what the sites are about, in the order the person wrote them.
 * @param now - the moment the sites were asked at.
 * @returns the stories to read, in order.
 */
export function choiceOf(stories: readonly Story[], topics: readonly string[], now: Date): StoryChoice[] {
  const { MOST } = CONSTANTS.NEWS;
  const chosen: Story[] = [];
  const given = ({ site }: Story): number => chosen.filter(story => story.site === site).length;
  // Each topic has as many turns as there are stories to read: with one topic alone, they are all of it.
  for (const topic of Array.from({ length: MOST }, () => topics).flat()) {
    const [next] = stories
      .filter(story => story.topic === topic && !chosen.includes(story))
      .sort((one, two) => Number(isFresh(two, now)) - Number(isFresh(one, now)) || given(one) - given(two));
    if (next !== undefined && chosen.length < MOST) chosen.push(next);
  }
  const top = topStoryOf(chosen, stories);
  return chosen
    .sort((one, two) => Number(two === top) - Number(one === top))
    .map(({ id }) => ({ id, summary: null, why: null }));
}

/**
 * Checks the stories somebody chooses.
 *
 * @param chosen - the stories, in order.
 * @param stories - the ones of the day.
 * @returns every field that breaks a rule; empty when there is none.
 */
export function choiceProblems(chosen: readonly StoryChoice[], stories: readonly Story[]): FieldProblem[] {
  const { MOST, SUMMARY_LENGTH, WHY_LENGTH } = CONSTANTS.NEWS;
  const ids = chosen.map(({ id }) => id);
  return [
    ...(ids.length === 0 || ids.length > MOST
      ? [{ field: 'stories', problem: `are ${ids.length}: choose from 1 to ${MOST}` }]
      : []),
    ...chosen.flatMap(({ id, summary, why }, index) => [
      ...(stories.some(story => story.id === id)
        ? []
        : [{ field: `stories.${index}.id`, problem: `is "${id}", which is not one of the stories of the day` }]),
      ...(ids.indexOf(id) < index
        ? [{ field: `stories.${index}.id`, problem: `is "${id}", which is there twice` }]
        : []),
      ...blankProblems(`stories.${index}.summary`, summary),
      ...lengthProblems(`stories.${index}.summary`, summary, SUMMARY_LENGTH),
      ...blankProblems(`stories.${index}.why`, why),
      ...lengthProblems(`stories.${index}.why`, why, WHY_LENGTH),
    ]),
  ];
}

/**
 * @param text - a text.
 * @returns its words alone, in small letters and without accents, each with a space before it.
 */
function plainOf(text: string): string {
  return plainWordsOf(text)
    .map(word => ` ${word}`)
    .join('');
}

/**
 * @param story - a story.
 * @param now - the moment the sites were asked at.
 * @returns whether it came out since the day before.
 */
function isFresh({ publishedAt }: Story, now: Date): boolean {
  return publishedAt >= new Date(now.getTime() - CONSTANTS.NEWS.FRESH_MS).toISOString();
}

/**
 * @param one - a moment, in ISO 8601 of Greenwich.
 * @param two - another.
 * @returns the one that comes first.
 */
function earliest(one: string, two: string): string {
  return one < two ? one : two;
}

/**
 * @param one - a story.
 * @param two - another.
 * @returns which goes first: the one that came out later.
 */
function newestFirst(one: Story, two: Story): number {
  return two.publishedAt.localeCompare(one.publishedAt);
}
