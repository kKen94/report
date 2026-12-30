import type { Story } from '@models';
import { FILM } from '../mocks/news.mock.ts';

/**
 * @param site - the site that tells it.
 * @param title - its title.
 * @returns a story of that site.
 */
export function storyOn(site: string, title: string): Story {
  return { ...FILM, id: `${site} ${title}`, site, title, link: `https://${site}/${encodeURIComponent(title)}` };
}
