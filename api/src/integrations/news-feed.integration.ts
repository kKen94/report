import { CONSTANTS } from '@constants';
import { askOutside, feedAddressIn, storiesOf } from '@helpers';
import { type NewsSite, ServiceUnavailableError, type Story } from '@models';

/** The sites the person reads, through the feed each of them has. */
export class NewsFeedIntegration {
  /**
   * Reads the stories of a site. The address can be the one of its feed or, as people know it, the one of a page that
   * says where the feed is.
   *
   * @param site - the site.
   * @returns the stories, in the order of the feed.
   * @throws ServiceUnavailableError when it does not answer, has no feed, or has one without a story that can be read.
   */
  async stories(site: NewsSite): Promise<Story[]> {
    const name = new URL(site.address).host;
    const answer = await this.ask(site.address, name);
    const own = storiesOf(answer, site);
    const feed = own === null ? feedAddressIn(answer, site.address) : null;
    const stories = feed === null ? own : storiesOf(await this.ask(feed, name), site);
    if (stories === null) throw new ServiceUnavailableError(`${name} has no feed the api can read`);
    if (stories.length === 0) throw new ServiceUnavailableError(`${name} has no story with a title, a date and a link`);
    return stories;
  }

  /**
   * @param address - where to ask.
   * @param name - what an error calls the site.
   * @returns what it answers with.
   * @throws ServiceUnavailableError when it does not answer.
   */
  private async ask(address: string, name: string): Promise<string> {
    const { ACCEPT, MAX_BYTES } = CONSTANTS.FEEDS;
    return askOutside({ url: new URL(address), name, accept: ACCEPT, limit: MAX_BYTES });
  }
}

/** The instance the services use. */
export const newsFeedIntegration = new NewsFeedIntegration();
