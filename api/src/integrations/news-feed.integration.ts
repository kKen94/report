import { CONSTANTS } from '@constants';
import { askOutside, feedAddressIn, storiesOf, timeLimit } from '@helpers';
import { type NewsSite, type OutsideRequest, ServiceUnavailableError, type Story } from '@models';

/** The sites the person reads, through the feed each of them has. */
export class NewsFeedIntegration {
  /**
   * @param readingMs - how long the api may take to read one answer.
   */
  constructor(private readonly readingMs: number = CONSTANTS.FEEDS.READING_MS) {}

  /**
   * Reads the stories of a site. The address can be the one of its feed or, as people know it, the one of a page that
   * says where the feed is.
   *
   * @param site - the site.
   * @returns the stories, in the order of the feed.
   * @throws ServiceUnavailableError when it does not answer, has no feed, or has one that cannot be read or without a
   * story.
   */
  async stories(site: NewsSite): Promise<Story[]> {
    const url = new URL(site.address);
    const name = url.host;
    const answer = await this.ask({ url, name });
    const own = this.read(name, () => storiesOf(answer, site));
    const feed = own === null ? this.read(name, () => feedAddressIn(answer, site.address)) : null;
    const linked = feed === null ? null : await this.ask({ url: new URL(feed), sentFrom: url, name });
    const stories = linked === null ? own : this.read(name, () => storiesOf(linked, site));
    if (stories === null) throw new ServiceUnavailableError(`${name} has no feed the api can read`);
    if (stories.length === 0) throw new ServiceUnavailableError(`${name} has no story with a title, a date and a link`);
    return stories;
  }

  /**
   * @param request - where to ask, and what an error calls the site.
   * @returns what it answers with.
   * @throws ServiceUnavailableError when it does not answer, or its answer would take more memory than there is.
   */
  private async ask(request: Pick<OutsideRequest, 'url' | 'sentFrom' | 'name'>): Promise<string> {
    const { ACCEPT, MAX_BYTES, MARK, MAX_MARKS } = CONSTANTS.FEEDS;
    const text = await askOutside({ ...request, accept: ACCEPT, limit: MAX_BYTES });
    if (text.split(MARK, MAX_MARKS + 1).length > MAX_MARKS) {
      throw new ServiceUnavailableError(`${request.name} answered with more than ${MAX_MARKS} tags`);
    }
    return text;
  }

  /**
   * Reads what a site has answered with. A stranger wrote it, and the api does nothing else meanwhile, so there is a
   * limit on how long it takes.
   *
   * @param name - what an error calls the site.
   * @param reading - what reads the answer.
   * @returns what it finds.
   * @throws ServiceUnavailableError when the time is over, or the answer cannot be read.
   */
  private read<T>(name: string, reading: () => T): T {
    try {
      return timeLimit(this.readingMs)(reading);
    } catch (error: unknown) {
      throw new ServiceUnavailableError(`${name} cannot be read (${(error as Error).message})`);
    }
  }
}

/** The instance the services use. */
export const newsFeedIntegration = new NewsFeedIntegration();
