import { describe, expect, it } from 'vitest';
import { CONSTANTS } from '@constants';
import { feedAddressIn, storiesOf } from '@helpers';
import type { Story } from '@models';
import { ATOM, BOOK, BOOKS, CINEMA, FILM, HOME_PAGE, RDF, RSS } from '../mocks/news.mock.ts';

/**
 * Reads a feed of one story, in RSS.
 *
 * @param parts - what the story has, besides a title, a date and a link of its own.
 * @returns the story; nothing when it is left out.
 */
function storyWith(parts: Readonly<Record<string, string>>): Story | undefined {
  const usual = { title: 'Titolo', pubDate: '2027-01-04T05:00:00Z', link: 'https://cinema.example/uno' };
  const written = Object.entries({ ...usual, ...parts }).map(([name, value]) => `<${name}>${value}</${name}>`);
  return storiesOf(`<rss><channel><item>${written.join('')}</item></channel></rss>`, CINEMA)?.[0];
}

describe('Given the feed of a site', () => {
  it('Then a story of RSS has its title, its text without the formatting and its address without the tracking', () => {
    expect.assertions(1);

    // The other one of the feed does not say when it came out.
    expect(storiesOf(RSS, CINEMA)).toEqual([{ ...FILM, id: expect.stringMatching(/^[\da-f]{12}$/) as string }]);
  });

  it('Then one of Atom has the address of its page, whole, and the day it came out', () => {
    expect.assertions(1);

    expect(storiesOf(ATOM, BOOKS)).toEqual([
      { ...BOOK, id: expect.any(String) as string, text: 'Trovato per caso, dopo un trasloco.' },
    ]);
  });

  it('Then one of RSS 1.0 is found beside the site', () => {
    expect.assertions(1);

    expect(storiesOf(RDF, BOOKS)).toMatchObject([
      { title: 'Una mostra di copertine', text: null, publishedAt: '2027-01-03T17:00:00.000Z' },
    ]);
  });

  it.each([
    ['a page', HOME_PAGE],
    ['a sentence', 'Too many requests'],
    ['nothing', ''],
    ['another kind of XML', '<sitemapindex><sitemap><loc>https://cinema.example</loc></sitemap></sitemapindex>'],
  ])('Then %s is no feed', (_case, text) => {
    expect.assertions(1);

    expect(storiesOf(text, CINEMA)).toBeNull();
  });

  it('Then a feed without stories has none', () => {
    expect.assertions(1);

    expect(storiesOf('<rss><channel><title>Il Fotogramma</title></channel></rss>', CINEMA)).toEqual([]);
  });

  it('Then the stories are the ones of the feed or of its channel, and not one written inside another', () => {
    expect.assertions(1);
    const parts = (name: string): string =>
      `<title>${name}</title><link>https://cinema.example/${name}</link><pubDate>2027-01-04</pubDate>`;
    const feed =
      `<rss><channel><item>${parts('fuori')}<item>${parts('dentro')}</item></item></channel>` +
      `<item>${parts('accanto')}</item></rss>`;

    expect(storiesOf(feed, CINEMA)?.map(({ title }) => title)).toEqual(['accanto', 'fuori']);
  });

  it('Then the same story has the same id every day, and another one has another', () => {
    expect.assertions(2);
    const [film] = storiesOf(RSS, CINEMA) ?? [];

    expect(storyWith({ link: FILM.link.replace('&', '&amp;') })?.id).toBe(film?.id);
    expect(storyWith({})?.id).not.toBe(film?.id);
  });
});

describe('Given the title of a story', () => {
  it.each([
    ['&lt;b&gt;Prima&lt;/b&gt; visione', 'Prima visione'],
    ['<![CDATA[Prima <em>vi</em>sione]]>', 'Prima visione'],
    ['Prima&lt;br&gt;visione', 'Prima visione'],
    ['Q&amp;amp;A con il regista', 'Q&A con il regista'],
    ['Q&amp;A con il regista', 'Q&A con il regista'],
    ['The &lt;dialog&gt; element, and &lt;body&gt;', 'The <dialog> element, and <body>'],
    ['Quando 3 &lt; 5', 'Quando 3 < 5'],
    ['  Due\n   righe\t', 'Due righe'],
    ['Un&#1;segno', 'Un segno'],
  ])('Then %j is read «%s»', (written, title) => {
    expect.assertions(1);

    expect(storyWith({ title: written })?.title).toBe(title);
  });

  it('Then a very long one is cut at a word', () => {
    expect.assertions(1);

    expect(storyWith({ title: 'parola '.repeat(60) })?.title).toBe(`${'parola '.repeat(42).trim()}…`);
  });

  it.each(['', '   ', '&lt;b&gt;&lt;/b&gt;'])('Then without one, as with %j, the story is left out', title => {
    expect.assertions(1);

    expect(storyWith({ title })).toBeUndefined();
  });
});

describe('Given a story without an address of its own', () => {
  it('Then it is left out: it would open the first page of the site', () => {
    expect.assertions(1);

    expect(storyWith({ link: '  ' })).toBeUndefined();
  });
});

describe('Given a story that has no title at all', () => {
  it('Then it is left out', () => {
    expect.assertions(1);
    const written = '<link>https://cinema.example/uno</link><pubDate>2027-01-04T05:00:00Z</pubDate>';

    expect(storiesOf(`<rss><channel><item>${written}</item></channel></rss>`, CINEMA)).toEqual([]);
  });
});

describe('Given what a site says of a story', () => {
  it.each([
    ['&lt;p&gt;Uno.&lt;/p&gt;&lt;p&gt;Due.&lt;/p&gt;', 'Uno. Due.'],
    ['Uno&lt;div&gt;Due&lt;/div&gt;Tre', 'Uno Due Tre'],
    ['&lt;script&gt;alert(1)&lt;/script&gt;Solo &lt;b&gt;que&lt;/b&gt;sto', 'Solo questo'],
    [
      '&lt;figure&gt;&lt;img src=x&gt;&lt;figcaption&gt;Foto&lt;/figcaption&gt;&lt;/figure&gt;&lt;p&gt;Il testo&lt;/p&gt;',
      'Il testo',
    ],
    ['Comincia qui [&amp;hellip;]', 'Comincia qui…'],
    ['Comincia qui [...]', 'Comincia qui…'],
    ['Il testo. The post Titolo appeared first on Il Fotogramma.', 'Il testo.'],
    ['Il testo. L&amp;#8217;articolo Titolo sembra essere il primo su Il Fotogramma.', 'Il testo.'],
    ["Il testo. L'articolo Titolo è tratto da Il Fotogramma.", 'Il testo.'],
    ['Una mostra racconta il faro &lt;a href="x"&gt;Leggi&lt;/a&gt;', 'Una mostra racconta il faro'],
    ['What it does. &lt;a href="x"&gt;Source&lt;/a&gt;', 'What it does.'],
    ['How a projector became Open Source', 'How a projector became Open Source'],
  ])('Then of %j one reads «%s»', (description, text) => {
    expect.assertions(1);

    expect(storyWith({ description })?.text).toBe(text);
  });

  it.each([
    ['a word alone', 'Comments'],
    ['the title again', 'Torna in sala &quot;Il faro&quot;'],
  ])('Then %s says nothing of it', (_case, description) => {
    expect.assertions(1);

    expect(storyWith({ title: 'Torna in sala &quot;Il faro&quot;', description })?.text).toBeNull();
  });

  it('Then the first part that says something is the one', () => {
    expect.assertions(2);

    expect(storyWith({ description: '&lt;img src=x&gt;', 'content:encoded': 'Il testo' })?.text).toBe('Il testo');
    expect(storyWith({ description: '' })?.text).toBeNull();
  });

  it.each([
    ['at the end of a sentence', 'Una frase di prova. '.repeat(40), 'Una frase di prova. '.repeat(25).trim()],
    ['at a word, when the sentence never ends', `Uno. ${'due '.repeat(200)}`, `Uno. ${'due '.repeat(123).trim()}…`],
    ['not at all, when it is as long as it may be', `Uno ${'a'.repeat(496)}`, `Uno ${'a'.repeat(496)}`],
  ])('Then a long one is cut %s', (_case, description, text) => {
    expect.assertions(2);

    expect(storyWith({ description })?.text).toBe(text);
    expect(text.length).toBeLessThanOrEqual(CONSTANTS.FEEDS.TEXT_LENGTH);
  });

  it('Then a character cut in half, which the database would refuse, is made whole', () => {
    expect.assertions(1);

    expect(storyWith({ description: 'Bene \ud83d fatto' })?.text).toBe('Bene \ufffd fatto');
  });
});

describe('Given the address of a story', () => {
  it.each([
    [{ link: '/due' }, 'https://cinema.example/due'],
    [{ link: ' https://cinema.example/due#fine ' }, 'https://cinema.example/due#fine'],
    [{ link: 'http://cinema.example/due?a=1&amp;utm_campaign=x' }, 'http://cinema.example/due?a=1'],
    [{ link: '', guid: 'https://cinema.example/tre' }, 'https://cinema.example/tre'],
    [{ link: 'mailto:ciao@cinema.example', guid: 'https://cinema.example/tre' }, 'https://cinema.example/tre'],
  ])('Then with %j it is %s', (parts, link) => {
    expect.assertions(1);

    expect(storyWith(parts)?.link).toBe(link);
  });

  it.each([
    ['https://cinema.example/native/un-divano', undefined],
    ['https://cinema.example/2027/Sponsored/un-divano/', undefined],
    ['https://cinema.example/native-speakers', 'https://cinema.example/native-speakers'],
    ['https://cinema.example/due?da=/promo/', 'https://cinema.example/due?da=/promo/'],
  ])('Then a story that says it is paid for is left out, and no other: %s', (address, link) => {
    expect.assertions(1);

    expect(storyWith({ link: address })?.link).toBe(link);
  });

  it.each([
    '',
    'javascript:alert(1)',
    'https://',
    `https://cinema.example/${'a'.repeat(2_000)}`,
    // Short as it is written, and long once it is an address: each letter takes six characters.
    `https://cinema.example/${'è'.repeat(1_000)}`,
  ])('Then a story that opens no page of the web is left out: %.30s', link => {
    expect.assertions(1);

    expect(storyWith({ link })).toBeUndefined();
  });

  it('Then one with thousands of what counts its readers is left out before anybody takes it off', () => {
    expect.assertions(2);
    const link = `https://cinema.example/due?${Array.from({ length: 20_000 }, (_, index) => `utm_${index}=x`).join('&amp;')}`;
    const start = performance.now();

    expect(storyWith({ link })).toBeUndefined();
    // Taken off one at a time they would take almost half a minute.
    expect(performance.now() - start).toBeLessThan(5_000);
  });

  it('Then what only tells it from the others is not one', () => {
    expect.assertions(1);
    const item = '<title>Titolo</title><pubDate>2027-01-04T05:00:00Z</pubDate>';
    const guid = '<guid isPermaLink="false">https://cinema.example/?p=3</guid>';

    expect(storiesOf(`<rss><item>${item}${guid}</item></rss>`, CINEMA)).toEqual([]);
  });
});

describe('Given the moment of a story', () => {
  it.each([
    [{ pubDate: 'Mon, 04 Jan 2027 06:00:00 +0100' }, '2027-01-04T05:00:00.000Z'],
    [{ pubDate: 'Mon, 04 Jan 2027 05:00:00 GMT' }, '2027-01-04T05:00:00.000Z'],
    [{ pubDate: 'ieri', 'dc:date': '2027-01-04T05:00:00Z' }, '2027-01-04T05:00:00.000Z'],
  ])('Then with %j it is %s', (parts, publishedAt) => {
    expect.assertions(1);

    expect(storyWith(parts)?.publishedAt).toBe(publishedAt);
  });

  it('Then a story that does not say it is left out', () => {
    expect.assertions(1);

    expect(storyWith({ pubDate: 'ieri' })).toBeUndefined();
  });
});

describe('Given a page of a site', () => {
  it('Then its feed is the first it names', () => {
    expect.assertions(1);

    expect(feedAddressIn(HOME_PAGE, BOOKS.address)).toBe('https://libri.example/atom.xml');
  });

  it.each([
    ['no link', '<html><head><title>Pagine</title></head></html>'],
    ['only a feed over HTTP', '<link rel="alternate" type="application/rss+xml" href="http://libri.example/feed">'],
    ['a link without an address', '<link rel="alternate" type="application/rss+xml">'],
    ['a feed of nobody', '<link type="application/rss+xml" href="/feed">'],
    ['a link of no type', '<link rel="alternate" href="/feed">'],
  ])('Then with %s it has none', (_case, page) => {
    expect.assertions(1);

    expect(feedAddressIn(page, BOOKS.address)).toBeNull();
  });
});
