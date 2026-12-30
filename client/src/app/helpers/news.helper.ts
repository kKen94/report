import { CONSTANTS } from '@constants';
import type {
  News,
  NewsPage,
  NewsShelf,
  NewsTile,
  OpenShelf,
  Report,
  Sentence,
  Story,
  StoryRow,
  StripDay,
} from '@models';
import { dayIn, dayLabelOf, dayTitleOf, daysBetween, shortDayOf } from './days.helper';
import { zoneOf } from './report.helper';
import { sinceWhen, wallClockOf } from './wall-clock.helper';
import { capitalOf, inLetters } from './words.helper';

/**
 * Makes the page of the news.
 *
 * @param report - the report.
 * @param read - the stories the person has read, by their ids.
 * @param now - the moment it is.
 * @param opened - what the person looks at in place of the stories of the day; nothing until they open something.
 * @returns the page; without sites, that some are needed.
 */
export function newsPageOf(report: Report, read: readonly string[], now: number, opened?: OpenShelf): NewsPage {
  const { news, savedStories } = report;
  const { day: today } = wallClockOf(now, zoneOf(report));
  const last = news?.day ?? today;
  /** Makes the rows of some stories: the ones of a day, or the saved ones, which are of none. */
  const rowsOf = (stories: readonly Story[], day?: string): StoryRow[] =>
    stories.map(story => ({
      ...story,
      about: aboutOf(story, day, today, zoneOf(report)),
      isRead: read.includes(story.id),
      isSaved: savedStories.includes(story.id),
    }));
  return {
    words: newsWordsOf(news, read),
    read: (news?.stories ?? []).map(({ id }) => read.includes(id)),
    shelf: news && {
      // With one alone there is nothing to choose from.
      days: news.earlier.length === 0 ? [] : [last, ...news.earlier].map(day => stripDayOf(day)),
      savedCount: savedStories.length,
      ...(opened
        ? openShelfOf(opened, today, savedStories.length, rowsOf)
        : { ...dayShelfOf(news, report, now, rowsOf(news.stories, last)), day: last, title: dayTitleOf(last, today) }),
    },
  };
}

/**
 * Makes the tile of the news.
 *
 * @param report - the report.
 * @param read - the stories the person has read, by their ids.
 * @returns the first story still to read, which is the main one of the day until it is read, with how much there is;
 * and whether each story has been read.
 */
export function newsTileOf({ news }: Report, read: readonly string[]): NewsTile {
  const stories = news?.stories ?? [];
  const words = newsWordsOf(news, read);
  const first = stories.find(({ id }) => !read.includes(id));
  const isRead = stories.map(({ id }) => read.includes(id));
  if (first === undefined) return { words, details: [], story: undefined, read: isRead };
  return {
    words: { lead: first.title, rest: '' },
    details: [`${first.topic}, ${first.site}`, `${words.lead} ${words.rest}`.replace(/\.$/, '')],
    story: first.id,
    read: isRead,
  };
}

/**
 * @param day - a day, as `YYYY-MM-DD`.
 * @returns it, as the row of the days shows it.
 */
function stripDayOf(day: string): StripDay {
  return { day, ...shortDayOf(day), label: dayLabelOf(day) };
}

/**
 * Makes the shelf of the last day, whose stories are in the report.
 *
 * @param news - the news.
 * @param report - the report.
 * @param now - the moment it is.
 * @param rows - its stories, as the list shows them.
 * @returns the shelf, but for its day.
 */
function dayShelfOf(
  { gatheredAt, stories }: News,
  report: Report,
  now: number,
  rows: readonly StoryRow[],
): Pick<NewsShelf, 'note' | 'stories' | 'empty' | 'rule'> {
  const when = gatheredAt === undefined ? '' : sinceWhen(gatheredAt, now, zoneOf(report));
  const isAlone = stories.length === 1;
  const isChosen = stories.some(({ why }) => why !== undefined);
  const gathered = isChosen ? `Scelt${isAlone ? 'a' : 'e'} per te` : `Raccolt${isAlone ? 'a' : 'e'}`;
  // Some sites give nothing but the titles.
  const hint = stories.some(({ summary }) => summary !== undefined)
    ? `, tocca ${isAlone ? 'il' : 'un'} titolo per il riassunto`
    : '';
  const isEmpty = stories.length === 0;
  return {
    note: isEmpty ? undefined : `${gathered} ${when}${hint}`,
    stories: rows,
    empty: gatheredAt === undefined ? CONSTANTS.NEWS.WAITING_WHY : CONSTANTS.NEWS.NOTHING_WHY,
    rule: isEmpty || isChosen || report.hasAssistant ? undefined : CONSTANTS.NEWS.RULE,
  };
}

/**
 * Makes the shelf the person has opened, whose stories the api gives on request.
 *
 * @param opened - the shelf, with what the api says of it.
 * @param today - the day it is, as `YYYY-MM-DD`.
 * @param savedCount - how many stories are saved, as the person left them.
 * @param rowsOf - makes the rows of its stories.
 * @returns the shelf.
 */
function openShelfOf(
  { name, list }: OpenShelf,
  today: string,
  savedCount: number,
  rowsOf: (stories: readonly Story[], day?: string) => StoryRow[],
): Omit<NewsShelf, 'days' | 'savedCount'> {
  const { SAVED, SAVED_TITLE, SAVED_NOTE, NO_SAVED } = CONSTANTS.NEWS;
  // The answer to what was opened before is not of this shelf.
  const stories = list.answered ? list.value : undefined;
  if (name !== SAVED) {
    const title = dayTitleOf(name, today);
    return { day: name, title, note: undefined, stories: stories && rowsOf(stories, name), empty: '', rule: undefined };
  }
  // One that is taken off stays until the person leaves, so a tap by mistake can be undone: an older answer still has it.
  const rows = stories && rowsOf(stories).filter(({ isSaved }) => isSaved || !list.loading);
  // Nor does it have the ones saved since: that there are none is not to say, while the next answer is on its way.
  const isKnown = rows?.length !== 0 || savedCount === 0 || !list.loading;
  const note = rows?.length ? SAVED_NOTE : undefined;
  return {
    day: undefined,
    title: SAVED_TITLE,
    note,
    stories: isKnown ? rows : undefined,
    empty: NO_SAVED,
    rule: undefined,
  };
}

/**
 * Says what a story is about and, unless it is of the day it is read on, when it came out.
 *
 * @param story - the story.
 * @param day - the day it was to be read on, as `YYYY-MM-DD`; nothing for a saved one.
 * @param today - the day it is.
 * @param timeZone - the time zone of the place.
 * @returns the words: `Scienza`, `Scienza, giovedì`.
 */
function aboutOf({ topic, publishedAt }: Story, day: string | undefined, today: string, timeZone: string): string {
  if (publishedAt === undefined) return topic;
  const { day: published } = wallClockOf(publishedAt, timeZone);
  // The sites are asked at dawn: what came out the day before is of the day.
  if (day !== undefined && daysBetween(published, day) <= 1) return topic;
  return `${topic}, ${dayIn(published, today)}`;
}

/**
 * Says how much there is to read.
 *
 * @param news - the news; nothing when there are no sites.
 * @param read - the stories the person has read, by their ids.
 * @returns the sentence: how many are left, and how long they take.
 */
function newsWordsOf(news: News | undefined, read: readonly string[]): Sentence {
  const { NOT_CONNECTED, WAITING, NOTHING, ALL_READ, ONE_READ } = CONSTANTS.NEWS;
  if (news === undefined) return NOT_CONNECTED;
  if (news.gatheredAt === undefined) return WAITING;
  if (news.stories.length === 0) return NOTHING;
  const left = news.stories.filter(({ id }) => !read.includes(id));
  if (left.length === 0) return news.stories.length === 1 ? ONE_READ : ALL_READ;
  const count = inLetters(left.length);
  const rest = `${readingTimeOf(left)}.`;
  if (left.length < news.stories.length) {
    return { lead: left.length === 1 ? 'Ne resta una,' : `Ne restano ${count},`, rest };
  }
  return { lead: `${capitalOf(count)} ${left.length === 1 ? 'notizia' : 'notizie'},`, rest };
}

/**
 * @param stories - the stories left to read.
 * @returns how long it takes to read what the page says of them: `un minuto`, `due minuti`.
 */
function readingTimeOf(stories: readonly Story[]): string {
  const words = stories.flatMap(({ title, summary = '' }) => `${title} ${summary}`.split(/\s+/)).length;
  const minutes = Math.max(1, Math.round(words / CONSTANTS.NEWS.WORDS_A_MINUTE));
  return minutes === 1 ? 'un minuto' : `${inLetters(minutes)} minuti`;
}
