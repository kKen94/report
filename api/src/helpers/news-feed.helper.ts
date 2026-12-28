import { createHash } from 'node:crypto';
import { DomUtils, Parser, parseDocument } from 'htmlparser2';
import { CONSTANTS } from '@constants';
import type { NewsSite, Story } from '@models';

/**
 * Reads the stories of a feed: RSS, RDF or Atom.
 *
 * What a site writes is a stranger's: its texts lose their formatting, and a story whose address opens no page of the
 * web is left out, as one that does not say what it is or when it came out, and one that is paid for.
 *
 * @param text - what the site answers with.
 * @param site - the site.
 * @returns the stories, in the order of the feed; `null` when it is not a feed.
 */
export function storiesOf(text: string, { topic, address }: NewsSite): Story[] | null {
  const { ROOTS, CHANNEL, ENTRIES, DATES, TEXTS, TITLE_LENGTH, TEXT_LENGTH, ID_LENGTH, PAID } = CONSTANTS.FEEDS;
  const [root] = DomUtils.getElementsByTagName(isOneOf(ROOTS), parseDocument(text, { xmlMode: true }).children, false);
  if (root === undefined) return null;
  // Nowhere else: a story inside another is of no feed, and would be read once more for each one it is in.
  const holders = [root, ...DomUtils.getElementsByTagName(CHANNEL, root.children, false)];
  const entries = holders.flatMap(({ children }) => DomUtils.getElementsByTagName(isOneOf(ENTRIES), children, false));
  return entries.flatMap(entry => {
    /** The parts of the story with a name, each as it is written: of one written in XHTML, its tags are its own. */
    const partsOf = (names: readonly string[]): { attribs: Record<string, string>; html: string }[] =>
      names.flatMap(name =>
        DomUtils.getElementsByTagName(name, entry.children, false).map(part => ({
          attribs: part.attribs,
          html: part.attribs['type'] === 'xhtml' ? DomUtils.getInnerHTML(part) : DomUtils.textContent(part),
        })),
      );
    const link = linkOf(partsOf(['link']), partsOf(['guid']), address);
    const title = shortened(titleOf(partsOf(['title'])[0]?.html ?? ''), TITLE_LENGTH);
    const at = partsOf(DATES)
      .map(({ html }) => Date.parse(html))
      .find(moment => !Number.isNaN(moment));
    if (link === null || title === '' || at === undefined || PAID.test(new URL(link).pathname)) return [];
    const said = partsOf(TEXTS)
      .map(({ html }) => shortened(unsigned(plainTextOf(html)), TEXT_LENGTH))
      // One word, such as «Comments», or the title once more, says nothing of it.
      .find(each => each.includes(' ') && each !== title);
    return [
      {
        id: createHash('sha256').update(link).digest('hex').slice(0, ID_LENGTH),
        topic,
        site: new URL(link).host.replace(/^www\./, ''),
        title,
        link,
        text: said ?? null,
        publishedAt: new Date(at).toISOString(),
      },
    ];
  });
}

/**
 * Looks in a page of the web for the address of its site's feed.
 *
 * @param text - the page.
 * @param address - its address.
 * @returns the address of the feed; `null` when the page names none that is over HTTPS.
 */
export function feedAddressIn(text: string, address: string): string | null {
  const found = DomUtils.getElementsByTagName('link', parseDocument(text).children).find(
    ({ attribs }) => /\balternate\b/i.test(attribs['rel'] ?? '') && CONSTANTS.FEEDS.TYPES.test(attribs['type'] ?? ''),
  );
  const feed = webAddressOf(found?.attribs['href'] ?? '', address);
  return feed?.startsWith('https:') ? feed : null;
}

/**
 * @param names - some names of tags.
 * @returns what says whether a tag has one of them.
 */
function isOneOf(names: readonly string[]): (name: string) => boolean {
  return name => names.includes(name);
}

/**
 * @param links - the links of a story: RSS writes the address inside, Atom in an attribute, one for each use.
 * @param guids - what tells it from the others in RSS, which is its address unless it says that it is not.
 * @param base - the address of the site, for a link that begins from it.
 * @returns the address of the story; `null` when it has none on the web.
 */
function linkOf(
  links: readonly { attribs: Record<string, string>; html: string }[],
  guids: readonly { attribs: Record<string, string>; html: string }[],
  base: string,
): string | null {
  const written = [
    ...links
      .filter(({ attribs }) => ['alternate', undefined].includes(attribs['rel']))
      .map(({ attribs, html }) => attribs['href'] ?? html),
    ...guids.filter(({ attribs }) => attribs['isPermaLink'] !== 'false').map(({ html }) => html),
  ];
  return written.map(each => webAddressOf(each, base)).find(each => each !== null) ?? null;
}

/**
 * @param written - an address, as a site writes it.
 * @param base - the address it may begin from.
 * @returns the address, without what a site adds to count where its readers come from; `null` when it is not of a page
 * on the web.
 */
function webAddressOf(written: string, base: string): string | null {
  const { TRACKING, LINK_LENGTH } = CONSTANTS.FEEDS;
  const address = written.trim();
  if (address === '' || address.length > LINK_LENGTH || !URL.canParse(address, base)) return null;
  const url = new URL(address, base);
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  const tracking = [...url.searchParams.keys()].filter(name => TRACKING.test(name));
  for (const name of tracking) url.searchParams.delete(name);
  return url.href.length > LINK_LENGTH ? null : url.href;
}

/**
 * @param html - a title, as a site writes it.
 * @returns the title: a tag in it is what it is about, unless it only formats it, as in `The <dialog> element`.
 */
function titleOf(html: string): string {
  return plainTextOf(html.replaceAll(CONSTANTS.FEEDS.NOT_FORMATTING, '&lt;'));
}

/**
 * @param html - a text with its formatting.
 * @returns what a person reads of it, in one line.
 */
function plainTextOf(html: string): string {
  const isInline = isOneOf(CONSTANTS.FEEDS.INLINE);
  const isUnread = isOneOf(CONSTANTS.FEEDS.UNREAD);
  const pieces: string[] = [];
  let unread = 0;
  const parser = new Parser({
    onopentagname: (name): void => {
      if (isUnread(name)) unread += 1;
      if (!isInline(name)) pieces.push(' ');
    },
    ontext: (text): void => {
      if (unread === 0) pieces.push(text);
    },
    onclosetag: (name): void => {
      if (isUnread(name)) unread -= 1;
      if (!isInline(name)) pieces.push(' ');
    },
  });
  parser.end(html);
  // Half of a character, or one that controls a machine, is nothing to read, and the database refuses some of them.
  return pieces
    .join('')
    .replace(/[\s\p{Cc}]+/gu, ' ')
    .trim()
    .toWellFormed();
}

/**
 * @param text - what a site says of a story.
 * @returns the text without what some sites add by themselves under every story: where it comes from, or its link.
 */
function unsigned(text: string): string {
  const { SIGNED_LENGTH, SIGNATURE, LAST_LINK, GOES_ON } = CONSTANTS.FEEDS;
  return text.slice(0, SIGNED_LENGTH).replace(SIGNATURE, '').replace(LAST_LINK, '').replace(GOES_ON, '…');
}

/**
 * @param text - a text.
 * @param most - how many characters it may have.
 * @returns the text, up to the last sentence that is whole when there is one far enough, or to the last word.
 */
function shortened(text: string, most: number): string {
  if (text.length <= most) return text;
  const cut = text.slice(0, most);
  const end = cut.lastIndexOf('. ') + 1;
  if (end > most / 2) return cut.slice(0, end);
  return `${cut.slice(0, cut.lastIndexOf(' ')).toWellFormed()}…`;
}
