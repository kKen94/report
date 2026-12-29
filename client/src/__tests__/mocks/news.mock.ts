import type { NewsAnswer, StoryAnswer } from '@models';
import { MONDAY } from './day.mock';

/**
 * The news of the Monday of the samples, gathered a minute after six: somebody has chosen the first one, and the last one
 * is of some days before. The ones of two other days can still be read.
 */
export const NEWS: NewsAnswer & { stories: StoryAnswer[] } = {
  day: MONDAY,
  gatheredAt: '2026-12-28T05:01:00.000Z',
  stories: [
    {
      id: 'film',
      topic: 'Cinema',
      site: 'cinema.example',
      title: 'Torna in sala «Il faro»',
      link: 'https://cinema.example/il-faro',
      publishedAt: '2026-12-27T17:00:00.000Z',
      summary: 'Il film del 1962 torna restaurato, da giovedì in quaranta sale.',
      why: 'ti piacciono i film restaurati',
    },
    {
      id: 'libro',
      topic: 'Libri',
      site: 'libri.example',
      title: 'Un inedito nel cassetto',
      link: 'https://libri.example/inedito',
      publishedAt: '2026-12-27T08:30:00.000Z',
      summary: 'Un romanzo mai uscito, trovato in una scatola dopo un trasloco.',
    },
    {
      id: 'mostra',
      topic: 'Cinema',
      site: 'cinema.example',
      title: 'I manifesti del muto in mostra',
      link: 'https://cinema.example/mostra',
      publishedAt: '2026-12-24T09:00:00.000Z',
    },
  ],
  earlier: ['2026-12-27', '2026-12-24'],
};

/** What there was to read the day before that Monday. */
export const BRIDGE: StoryAnswer = {
  id: 'ponte',
  topic: 'Case e città',
  site: 'urbana.example',
  title: 'Il ponte pedonale apre a marzo',
  link: 'https://urbana.example/ponte',
  publishedAt: '2026-12-26T15:00:00.000Z',
};
