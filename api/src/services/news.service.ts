import { createHash } from 'node:crypto';
import { CONSTANTS } from '@constants';
import { deps } from '@deps';
import {
  addDays,
  choiceOf,
  choiceProblems,
  dayAt,
  gatheredOf,
  isDay,
  logger,
  newsDayAt,
  refuseProblems,
  wantedOf,
} from '@helpers';
import { newsFeedIntegration } from '@integrations';
import {
  BadRequestError,
  type ChosenStory,
  type News,
  type NewsDay,
  type NewsSite,
  NotFoundError,
  type Story,
  type StoryChoice,
} from '@models';
import { newsRepository } from '@repositories';
import { placeService } from './place.service.ts';

/**
 * The news of the day. Early in the morning the api asks the sites the person has written on the server for what they
 * have, and picks a few stories; an assistant can pick them better, and say what each is about. They stay the same all
 * day, so they can be finished.
 */
export class NewsService {
  /**
   * @param timeZone - the zone of the place, for the hour the day of the news begins at.
   * @param now - the moment they are read at.
   * @returns the news to read, as they were last gathered; `null` when there are no sites.
   */
  async read(timeZone: string, now = new Date()): Promise<News | null> {
    if (deps().environment.news.sites.length === 0) return null;
    const last = await newsRepository.last();
    if (last === null) return { day: null, gatheredAt: null, stories: [], earlier: [] };
    const stories = this.toRead(last);
    const earlier = await newsRepository.before(last.day);
    // The stories of the day before stay until a site answers. That there were none says nothing of the day after.
    if (stories.length === 0 && last.day < newsDayAt(now, timeZone)) {
      return { day: null, gatheredAt: null, stories, earlier };
    }
    return { day: last.day, gatheredAt: last.gatheredAt, stories, earlier };
  }

  /**
   * @param day - a day, as `YYYY-MM-DD`.
   * @returns the stories there were to read, in order.
   * @throws NotFoundError when there were none, or they have been forgotten.
   */
  async on(day: string): Promise<ChosenStory[]> {
    const news = isDay(day) ? await newsRepository.on(day) : null;
    if (news === null || news.chosen.length === 0) throw new NotFoundError(`There are no news of ${day}`);
    return this.toRead(news);
  }

  /**
   * @param id - a story.
   * @returns the story, as the person has it to read; `null` when it is in none of the days that are kept.
   */
  async find(id: string): Promise<ChosenStory | null> {
    const news = await newsRepository.withStory(id);
    // One that is not to read any more, because somebody has just chosen others, can still be on the person's screen.
    const choice = news?.chosen.find(each => each.id === id) ?? { id, summary: null, why: null };
    const [story] = this.toRead({ stories: news?.stories ?? [], chosen: [choice] });
    return story ?? null;
  }

  /**
   * @returns every story of the day, and which are to read; until the sites are asked, in the morning, the ones of the
   * day before.
   * @throws NotFoundError when there are none yet.
   */
  async list(): Promise<NewsDay> {
    const last = deps().environment.news.sites.length === 0 ? null : await newsRepository.last();
    if (last === null) {
      throw new NotFoundError(
        'There are no news: the sites to read are written in a file on the server, and asked daily',
      );
    }
    return last;
  }

  /**
   * Chooses the stories to read today, in place of the ones chosen before.
   *
   * @param stories - the stories, in order, among the ones of the day.
   * @param now - the moment they are chosen at.
   * @returns the stories to read.
   * @throws BadRequestError when a rule is broken, such as a story that is not of the day, or the news of today are not
   * there yet, and the choice would go with the ones of the day before: then nothing changes.
   * @throws NotFoundError when there are no news yet.
   */
  async choose(stories: readonly StoryChoice[], now = new Date()): Promise<ChosenStory[]> {
    const news = await this.list();
    const timeZone = await placeService.timeZone();
    // It can be of the day after, when the person has just come from further east.
    if (news.day < dayAt(now, timeZone)) {
      throw new BadRequestError(
        `These are the news of ${news.day}, and the ones of today take their place. The sites are asked from ` +
          `${CONSTANTS.NEWS.FIRST_HOUR}:00 on, ${timeZone} time: read list_news again after that, and choose then`,
      );
    }
    const chosen = stories.map(({ id, summary, why }) => ({
      id,
      summary: summary?.trim() ?? null,
      why: why?.trim() ?? null,
    }));
    refuseProblems(choiceProblems(chosen, news.stories));
    await newsRepository.choose(news.day, chosen);
    return this.toRead({ ...news, chosen });
  }

  /**
   * Gathers the news of the day, once: from its first hour on, or as soon as the person writes something else in the
   * file of the sites. A site that does not answer is left out, and does not stop the others.
   *
   * @param timeZone - the zone of the place, for the hour the day of the news begins at.
   * @param now - the moment of the request.
   * @returns whether they are there: `false` when no site has answered, so it is worth asking again.
   */
  async refresh(timeZone: string, now = new Date()): Promise<boolean> {
    const { news } = deps().environment;
    if (news.sites.length === 0) return true;
    const day = newsDayAt(now, timeZone);
    const sites = createHash('sha256').update(JSON.stringify(news)).digest('hex');
    if (await newsRepository.has(day, sites)) return true;
    const answers = await Promise.all(news.sites.map(async site => this.storiesOf(site)));
    const heard = answers.filter(answer => answer !== null).map(answer => wantedOf(answer, news.unwanted));
    if (heard.length === 0) return false;
    const stories = gatheredOf(heard, await newsRepository.chosenBesides(day), now);
    const chosen = choiceOf(stories, [...new Set(news.sites.map(({ topic }) => topic))], now);
    await newsRepository.save({ day, gatheredAt: now, sites, stories, chosen });
    await newsRepository.forgetBefore(addDays(day, -CONSTANTS.NEWS.DAYS_KEPT));
    return true;
  }

  /**
   * @param site - a site.
   * @returns what it has; `null` when it does not answer, which the log says.
   */
  private async storiesOf(site: NewsSite): Promise<Story[] | null> {
    try {
      return await newsFeedIntegration.stories(site);
    } catch (error: unknown) {
      logger.warn('A site was not read for the news', { reason: (error as Error).message });
      return null;
    }
  }

  /**
   * @param news - the news of a day.
   * @returns the stories to read, in order, each with what it says: what the site does, unless the assistant has said it
   * better.
   */
  private toRead({ stories, chosen }: Pick<NewsDay, 'stories' | 'chosen'>): ChosenStory[] {
    return chosen.flatMap(({ id, summary, why }) =>
      stories
        .filter(story => story.id === id)
        .map(({ text, ...story }) => ({ ...story, summary: summary ?? text, why })),
    );
  }
}

/** The instance the MCP tools and the other services use. */
export const newsService = new NewsService();
