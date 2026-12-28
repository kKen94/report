import { createHash } from 'node:crypto';
import { CONSTANTS } from '@constants';
import { deps } from '@deps';
import { addDays, choiceOf, choiceProblems, dayAt, gatheredOf, logger, refuseProblems } from '@helpers';
import { newsFeedIntegration } from '@integrations';
import {
  type ChosenStory,
  type News,
  type NewsDay,
  type NewsSite,
  NotFoundError,
  type Story,
  type StoryChoice,
} from '@models';
import { newsRepository } from '@repositories';

/**
 * The news of the day. Early in the morning the api asks the sites the person has written on the server for what they
 * have, and picks a few stories; Claude can pick them better, and say what each is about. They stay the same all day, so
 * they can be finished.
 */
export class NewsService {
  /**
   * @returns the news to read, as they were last gathered; `null` when there are no sites.
   */
  async read(): Promise<News | null> {
    if (deps().environment.newsSites.length === 0) return null;
    const last = await newsRepository.last();
    if (last === null) return { gatheredAt: null, stories: [] };
    return { gatheredAt: last.gatheredAt, stories: this.toRead(last) };
  }

  /**
   * @returns every story of the day, and which are to read.
   * @throws NotFoundError when there are none yet.
   */
  async list(): Promise<NewsDay> {
    const last = deps().environment.newsSites.length === 0 ? null : await newsRepository.last();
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
   * @returns the stories to read.
   * @throws BadRequestError when a rule is broken, such as a story that is not of the day: then nothing changes.
   * @throws NotFoundError when there are no news yet.
   */
  async choose(stories: readonly StoryChoice[]): Promise<ChosenStory[]> {
    const news = await this.list();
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
   * Gathers the news of the day, once: from its first hour on, or as soon as the sites are others. A site that does not
   * answer is left out, and does not stop the others.
   *
   * @param timeZone - the zone of the place, for the hour the day of the news begins at.
   * @param now - the moment of the request.
   * @returns whether they are there: `false` when no site has answered, so it is worth asking again.
   */
  async refresh(timeZone: string, now = new Date()): Promise<boolean> {
    const { newsSites } = deps().environment;
    if (newsSites.length === 0) return true;
    const day = dayAt(new Date(now.getTime() - CONSTANTS.NEWS.FIRST_HOUR_MS), timeZone);
    const sites = createHash('sha256').update(JSON.stringify(newsSites)).digest('hex');
    if (await newsRepository.has(day, sites)) return true;
    const answers = await Promise.all(newsSites.map(async site => this.storiesOf(site)));
    const heard = answers.filter(answer => answer !== null);
    if (heard.length === 0) return false;
    const stories = gatheredOf(heard, now);
    const topics = [...new Set(newsSites.map(({ topic }) => topic))];
    const chosen = choiceOf(stories, topics, await newsRepository.chosenBesides(day));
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
   * @returns the stories to read, in order, each with what it says: what the site does, unless Claude has said it better.
   */
  private toRead({ stories, chosen }: Pick<NewsDay, 'stories' | 'chosen'>): ChosenStory[] {
    return chosen.flatMap(({ id, summary, why }) =>
      stories
        .filter(story => story.id === id)
        .map(({ topic, site, title, link, text }) => ({ id, topic, site, title, link, summary: summary ?? text, why })),
    );
  }
}

/** The instance the MCP tools and the other services use. */
export const newsService = new NewsService();
