import type { ChosenStory, NewsDay, NewsSite, Story } from '@models';

/** The file on the server with some made-up sites, and what it says. */
export const NEWS_FILE = `# I siti che leggo
Cinema  https://cinema.example/feed/

Lettere e filosofia https://libri.example

# E quello che non mi interessa
- Scherma, fantacalc
-gossip
`;
export const CINEMA: NewsSite = { topic: 'Cinema', address: 'https://cinema.example/feed/' };
export const BOOKS: NewsSite = { topic: 'Lettere e filosofia', address: 'https://libri.example' };
export const UNWANTED = ['Scherma', 'fantacalc', 'gossip'];

/** A feed of RSS 2.0, the way WordPress writes one. */
export const RSS = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/">
<channel>
  <title>Il Fotogramma</title>
  <link>https://cinema.example</link>
  <item>
    <title>Torna in sala &#8220;Il faro&#8221; &amp; altri restauri</title>
    <link>https://www.cinema.example/il-faro/?utm_source=rss&amp;p=7&amp;utm_medium=feed</link>
    <pubDate>Mon, 04 Jan 2027 06:30:00 +0100</pubDate>
    <guid isPermaLink="false">https://cinema.example/?p=7</guid>
    <description><![CDATA[<p>Il film del 1962 torna <em>re</em>staurato.</p><p>Da gioved&igrave;, in 40 sale [&#8230;]</p>
<p>L&#8217;articolo <a href="https://cinema.example/il-faro/">Torna in sala</a> proviene da <a href="https://cinema.example">Il Fotogramma</a>.</p>]]></description>
    <content:encoded><![CDATA[<p>Il testo intero.</p>]]></content:encoded>
  </item>
  <item>
    <title>Senza data</title>
    <link>https://cinema.example/senza-data/</link>
  </item>
</channel>
</rss>`;

/** A feed of Atom, with more than one link for each story. */
export const ATOM = `<?xml version="1.0"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>Pagine</title>
  <link rel="self" href="https://libri.example/atom.xml"/>
  <entry>
    <title type="html">Un inedito nel &lt;b&gt;cassetto&lt;/b&gt;</title>
    <link rel="replies" href="https://libri.example/inedito/commenti"/>
    <link rel="alternate" href="/inedito"/>
    <updated>2027-01-04T09:00:00Z</updated>
    <published>2027-01-04T05:00:00Z</published>
    <summary type="xhtml"><div xmlns="http://www.w3.org/1999/xhtml">Trovato <i>per caso</i>,<br/>dopo un trasloco.</div></summary>
  </entry>
</feed>`;

/** A feed of RSS 1.0, whose stories are beside the site and not inside it. */
export const RDF = `<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns="http://purl.org/rss/1.0/" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel rdf:about="https://libri.example"><title>Pagine</title></channel>
  <item rdf:about="https://libri.example/mostra">
    <title>Una mostra di copertine</title>
    <link>https://libri.example/mostra</link>
    <dc:date>2027-01-03T18:00:00+01:00</dc:date>
  </item>
</rdf:RDF>`;

/** The first page of a site, which says where its feed is, after the ones of other things. */
export const HOME_PAGE = `<!doctype html>
<html lang="it"><head>
  <link rel="stylesheet" href="/stile.css">
  <link rel="alternate" hreflang="en" href="/en">
  <link rel="alternate" type="application/atom+xml" title="Pagine" href="/atom.xml">
  <link rel="alternate" type="application/rss+xml" title="Commenti" href="/commenti.xml">
</head><body><p>Ciao</p></body></html>`;

/** The two stories of the samples, as the api keeps them. */
export const FILM: Story = {
  id: '5a1f0c3b9d2e',
  topic: 'Cinema',
  site: 'cinema.example',
  title: 'Torna in sala “Il faro” & altri restauri',
  link: 'https://www.cinema.example/il-faro/?p=7',
  text: 'Il film del 1962 torna restaurato. Da giovedì, in 40 sale…',
  publishedAt: '2027-01-04T05:30:00.000Z',
};
export const BOOK: Story = {
  id: '77e0b4c81a6d',
  topic: 'Lettere e filosofia',
  site: 'libri.example',
  title: 'Un inedito nel cassetto',
  link: 'https://libri.example/inedito',
  text: null,
  publishedAt: '2027-01-04T05:00:00.000Z',
};

/** The news of the first day of the samples, with one story chosen by the api and one by the assistant. */
export const NEWS_DAY: NewsDay = {
  day: '2027-01-04',
  gatheredAt: new Date('2027-01-04T05:01:00Z'),
  sites: 'the digest of the two sites',
  stories: [FILM, BOOK],
  chosen: [
    { id: BOOK.id, summary: 'Era in una scatola, dopo un trasloco.', why: 'ti piacciono gli inediti' },
    { id: FILM.id, summary: null, why: null },
  ],
};

const { text: FILM_TEXT, ...WHOLE_FILM } = FILM;
const { text: _none, ...WHOLE_BOOK } = BOOK;

/** The same two, as the person reads them: one with what its site says, one with what the assistant does. */
export const FILM_TO_READ: ChosenStory = { ...WHOLE_FILM, summary: FILM_TEXT, why: null };
export const BOOK_TO_READ: ChosenStory = {
  ...WHOLE_BOOK,
  summary: 'Era in una scatola, dopo un trasloco.',
  why: 'ti piacciono gli inediti',
};
