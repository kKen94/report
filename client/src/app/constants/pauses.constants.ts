import type { InfoRow, Pause } from '@models';

/** What most of the pages that wait are waiting for. */
const ASSISTANT_AT_HOME = {
  id: 'assistant',
  icon: 'robot',
  title: 'Un’AI che gira in casa',
  detail: 'Su un computer nostro, senza mandare niente fuori',
} as const satisfies InfoRow;

/** The end of the sentence of what waits for one, when it is more than one thing. */
const THEY_WAIT = 'Aspettano un’AI in casa.';

/** Why what an assistant could write today waits all the same. */
const NOBODY_ELSE =
  'Oggi dovrebbe essere quella di un servizio esterno, e questa pagina non deve dipendere da nessuno.';

/** What the pages say while they wait for an assistant that runs at home: why, for what, and what there will be. */
export const PAUSES = {
  /** The two parts of a page; until then the deadlines can go in a calendar, once there is one. */
  DEADLINES: 'In pausa: le scrive un’AI, e aspettiamo quella che girerà in casa.',
  IN_CALENDAR: 'Intanto segnale in calendario: le trovi tra gli impegni.',
  NO_CALENDAR: 'Intanto collega un calendario, e segnale lì.',
  PARCELS: 'In pausa: li cerca un’AI nelle mail dei corrieri, e aspettiamo quella che girerà in casa.',
  TRIPS: {
    words: { lead: 'Viaggi in pausa.', rest: THEY_WAIT },
    why: `I viaggi li scrive un’AI: legge le prenotazioni e le mette in fila. ${NOBODY_ELSE}`,
    awaited: [ASSISTANT_AT_HOME],
    promised: [
      { id: 'distance', icon: 'plane', title: 'Quanto manca', detail: 'I giorni alla partenza, e la luce là' },
      { id: 'stays', icon: 'bed', title: 'Dove dormi', detail: 'Ogni alloggio, e fino a quando lo disdici gratis' },
      { id: 'weather', icon: 'partly', title: 'Che tempo trovi', detail: 'La previsione, giorno per giorno' },
    ],
  },
  HOUSE: {
    words: { lead: 'Pacchi in pausa.', rest: THEY_WAIT },
    why: `I pacchi li trova un’AI nelle mail dei corrieri. ${NOBODY_ELSE}`,
    awaited: [ASSISTANT_AT_HOME],
    promised: [
      { id: 'coming', icon: 'box', title: 'Cosa arriva', detail: 'Ogni pacco, e per quando' },
      { id: 'road', icon: 'car', title: 'A che punto è', detail: 'In viaggio, o già in consegna' },
      { id: 'kept', icon: 'calendar', title: 'Quelli da ritirare', detail: 'Dove, ed entro quando' },
    ],
  },
  MONEY: {
    words: { lead: 'Soldi in pausa.', rest: THEY_WAIT },
    why: 'Per leggere le spese e darti consigli serve un’AI, e i tuoi conti non devono uscire di casa.',
    awaited: [
      ASSISTANT_AT_HOME,
      { id: 'bank', icon: 'bank', title: 'I movimenti della banca', detail: 'Con un accesso che può solo leggere' },
    ],
    promised: [
      { id: 'spending', icon: 'coin', title: 'Dove vanno i soldi', detail: 'Le spese del mese, divise per tipo' },
      { id: 'taxes', icon: 'tax', title: 'Le tasse da pagare', detail: 'Quanto mettere da parte, e per quando' },
      { id: 'advice', icon: 'bulb', title: 'Qualche consiglio', detail: 'Da quanto guadagni e da quanto spendi' },
    ],
  },
  HEALTH: {
    words: { lead: 'Salute in pausa.', rest: 'Aspetta un’AI in casa.' },
    why: 'Sonno e battito sono dati delicati: deve leggerli solo un’AI che gira in casa.',
    awaited: [
      ASSISTANT_AT_HOME,
      { id: 'phone', icon: 'phone', title: 'I dati del telefono', detail: 'Mandati qui, e a nessun altro' },
    ],
    promised: [
      { id: 'sleep', icon: 'moon', title: 'Come dormi', detail: 'Le ore di sonno, notte per notte' },
      { id: 'heart', icon: 'heart', title: 'Il cuore a riposo', detail: 'Come va rispetto alle ultime settimane' },
      { id: 'movement', icon: 'walk', title: 'Quanto ti muovi', detail: 'I passi e gli allenamenti' },
    ],
  },
} as const satisfies Record<string, Pause | string>;
