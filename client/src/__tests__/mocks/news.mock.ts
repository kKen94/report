import type { NewsAnswer } from '@models';

/** The news of the Monday of the samples, gathered a minute after six: somebody has chosen the first one. */
export const NEWS: NewsAnswer = {
  gatheredAt: '2026-12-28T05:01:00.000Z',
  stories: [
    {
      id: 'film',
      topic: 'Cinema',
      site: 'cinema.example',
      title: 'Torna in sala «Il faro»',
      link: 'https://cinema.example/il-faro',
      summary: 'Il film del 1962 torna restaurato, da giovedì in quaranta sale.',
      why: 'ti piacciono i film restaurati',
    },
    {
      id: 'libro',
      topic: 'Libri',
      site: 'libri.example',
      title: 'Un inedito nel cassetto',
      link: 'https://libri.example/inedito',
      summary: 'Un romanzo mai uscito, trovato in una scatola dopo un trasloco.',
    },
    {
      id: 'mostra',
      topic: 'Cinema',
      site: 'cinema.example',
      title: 'I manifesti del muto in mostra',
      link: 'https://cinema.example/mostra',
    },
  ],
};
