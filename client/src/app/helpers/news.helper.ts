import { CONSTANTS } from '@constants';
import type { News, NewsPage, NewsTile, Report, Sentence, Story } from '@models';
import { zoneOf } from './report.helper';
import { sinceWhen } from './wall-clock.helper';
import { capitalOf, inLetters } from './words.helper';

/**
 * Makes the page of the news.
 *
 * @param report - the report.
 * @param read - the stories the person has read, by their ids.
 * @param now - the moment it is.
 * @returns the page; without sites, that some are needed.
 */
export function newsPageOf(report: Report, read: readonly string[], now: number): NewsPage {
  const { news } = report;
  const stories = (news?.stories ?? []).map(story => ({ ...story, isRead: read.includes(story.id) }));
  const when = news?.gatheredAt === undefined ? '' : sinceWhen(news.gatheredAt, now, zoneOf(report));
  const isAlone = stories.length === 1;
  const isChosen = stories.some(({ why }) => why !== undefined);
  // Some sites give nothing but the titles.
  const hint = stories.some(({ summary }) => summary !== undefined)
    ? `, tocca ${isAlone ? 'il' : 'un'} titolo per il riassunto`
    : '';
  return {
    words: newsWordsOf(news, read),
    read: stories.map(({ isRead }) => isRead),
    list:
      stories.length === 0
        ? undefined
        : {
            title: isChosen ? `Scelt${isAlone ? 'a' : 'e'} per te` : 'Dai tuoi siti',
            note: `Raccolt${isAlone ? 'a' : 'e'} ${when}${hint}`,
            stories,
            rule: isChosen || report.hasAssistant ? undefined : CONSTANTS.NEWS.RULE,
          },
    empty: news !== undefined && stories.length === 0 ? whyEmpty(news) : undefined,
  };
}

/**
 * Makes the tile of the news.
 *
 * @param report - the report.
 * @param read - the stories the person has read, by their ids.
 * @returns the line, and whether each story has been read.
 */
export function newsTileOf({ news }: Report, read: readonly string[]): NewsTile {
  const { lead, rest } = newsWordsOf(news, read);
  return {
    line: news === undefined ? 'Nessun sito collegato' : `${lead} ${rest}`.replace(/\.$/, ''),
    read: (news?.stories ?? []).map(({ id }) => read.includes(id)),
  };
}

/**
 * @param news - the news of a day without stories.
 * @returns why there are none, and when there may be some.
 */
function whyEmpty(news: News): string {
  return news.gatheredAt === undefined ? CONSTANTS.NEWS.WAITING_WHY : CONSTANTS.NEWS.NOTHING_WHY;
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
