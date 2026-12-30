import type {
  Condition,
  ConditionLook,
  DayTile,
  Light,
  LinePart,
  LoadProblem,
  NavLink,
  NoticeState,
  NoticeWishes,
  Parcel,
  PositionProblem,
  Sentence,
  Sky,
  ThemeOption,
  Tint,
  WeatherFall,
  WeatherMoment,
} from '@models';

/** The hue of each page, on the wheel of oklch; the one of the day changes with the sky. */
const HUES = { DAY: 250, AGENDA: 305, NEWS: 95, TRIPS: 205, HOUSE: 55, MONEY: 165, HEALTH: 5 } as const;

/** The pages, by what they are of: the sections, and the ones a tile of the day opens. */
const PAGES = {
  TODAY: { path: '/oggi', label: 'Oggi', icon: 'tiles', hue: HUES.DAY },
  WEATHER: { path: '/meteo', label: 'Meteo', icon: 'partly', hue: HUES.DAY, opening: 'opening-weather' },
  AGENDA: { path: '/agenda', label: 'Agenda', icon: 'calendar', hue: HUES.AGENDA, opening: 'opening-agenda' },
  NEWS: { path: '/notizie', label: 'Notizie', icon: 'news', hue: HUES.NEWS, isBright: true, opening: 'opening-news' },
  TRIPS: { path: '/oggi/viaggi', label: 'Viaggi', icon: 'plane', hue: HUES.TRIPS, opening: 'opening-trips' },
  HOUSE: { path: '/oggi/casa', label: 'Casa', icon: 'home', hue: HUES.HOUSE, opening: 'opening-house' },
  MONEY: { path: '/soldi', label: 'Soldi', icon: 'coin', hue: HUES.MONEY, opening: 'opening-money' },
  HEALTH: { path: '/oggi/salute', label: 'Salute', icon: 'heart', hue: HUES.HEALTH, opening: 'opening-health' },
} as const satisfies Record<string, NavLink>;

/** The sky until somebody says where they are: a good one, as nobody knows the real one. */
const FIRST_SKY = {
  condition: 'clear',
  light: 'day',
  way: 0.5,
  hue: 250,
  chroma: 1,
  night: false,
} as const satisfies Sky;

/** What there is to say of a sky nobody knows: the api asks for it again by itself. */
const NO_HEADLINE = { lead: 'Il cielo non risponde,', rest: 'riprovo tra poco.' } as const satisfies Sentence;

/**
 * The client's fixed values: the same on every device. Every fixed value is in this folder, even one that a single file
 * reads, so each file holds one kind of thing: the architecture spec fails on a fixed value declared anywhere else.
 */
export const CONSTANTS = {
  /** Where the chosen theme is saved in the browser; public/theme.js reads the same key before the first paint. */
  THEME_STORAGE_KEY: 'report.theme',
  /** Where the browser keeps the last report, with the ticks still to send: it is what is read without a network. */
  REPORT_STORAGE_KEY: 'report.last',
  /** Where the browser keeps which stories of the news have been read. */
  READ_STORAGE_KEY: 'report.read',
  /** Where the browser keeps that the report goes where this device is. */
  FOLLOW_STORAGE_KEY: 'report.follow',
  /** Where the browser keeps the time it asked the morning notice for, and the address it gave. */
  NOTICE_STORAGE_KEY: 'report.notice',
  /** What arrives where nothing was asked for. */
  NO_NOTICES: { time: null, departures: false } satisfies NoticeWishes,
  /** The language the pages are written in. */
  LOCALE: 'it-IT',
  /** The time zone of the days until a place is chosen: the api's own. */
  FIRST_TIME_ZONE: 'Europe/Rome',
  /** How long they last, in milliseconds. */
  MINUTE_MS: 60_000,
  HOUR_MS: 3_600_000,
  DAY_MS: 86_400_000,
  /** The minutes of a day. */
  DAY_MINUTES: 1_440,
  /** How long a request waits for an answer, in milliseconds: a signal can be there and not work. */
  REQUEST_TIMEOUT_MS: 15_000,
  /** How often the pages look at the time, in milliseconds: the minute they show is never late by more. */
  CLOCK_MS: 15_000,
  /** A report asked for less than this long ago, in milliseconds, is not asked for again when the minute changes. */
  RECENT_MS: 30_000,
  /** The header in which every answer of the api says which release it comes from. */
  RELEASE_HEADER: 'X-Release',
  /** How long the app waits for another release to download, in milliseconds: past it, it looks again a minute later. */
  DOWNLOAD_TIMEOUT_MS: 60_000,
  /** What the page hears while there are fingers on the screen: how many are left on it. */
  TOUCHES: ['touchstart', 'touchend', 'touchcancel'],
  /** What a person is in the middle of: an open sheet, story or day, or a field with something written in it. */
  BUSY_WITH: 'dialog[open], details[open], [aria-expanded=true], input[type=search]:not(:placeholder-shown)',
  /** What a page adds to its address to be asked to the server, and not to the copy on the phone (Angular's own word). */
  FROM_SERVER: 'ngsw-bypass',
  /** For how long what the api asks every minute holds, in milliseconds. */
  FRESH_MS: 10 * 60_000,
  /** After this long without an answer a calendar has stopped, in milliseconds: the api asks it every ten minutes. */
  STOPPED_MS: 60 * 60_000,
  /** How long the search waits after the last letter before it asks the api, in milliseconds. */
  SEARCH_WAIT_MS: 300,
  /** The letters a search needs: the api refuses fewer. */
  SEARCH_LETTERS: 2,
  POSITION: {
    /** How often a device that is followed says where it is, while the app is in view, in milliseconds. */
    AGAIN_MS: 10 * 60_000,
    /** How old the point it knows already may be, and how long it may look for another, in milliseconds. */
    ASKED: { maximumAge: 60_000, timeout: 15_000 } satisfies PositionOptions,
    /** How long the app waits for it in all, in milliseconds: the first time there is a question to answer. */
    LIMIT_MS: 60_000,
    /** Why it is not known. */
    TEXTS: {
      blocked:
        'Mi serve il permesso per la posizione. Se non te lo chiede più, riattivalo nelle impostazioni del telefono o del browser.',
      'not-found': 'Non trovo la tua posizione: riprova tra poco, o cerca la città.',
    } satisfies Record<Exclude<PositionProblem, LoadProblem>, string>,
  },
  /** How long a degree of a meridian is, in kilometres. */
  DEGREE_KM: 111.2,
  /** Two places nearer than this, in kilometres, have the same light: a few minutes of sun apart, at most. */
  SAME_LIGHT_KM: 50,
  /** How long the hour shown by dragging the day line stays, once it is let go, in milliseconds. */
  PEEK_MS: 1_400,
  /** The time the morning notice is proposed at. */
  NOTICE_TIME: '07:30',
  /** How far from the top a part of a page stops, under the header that stays there, in pixels. */
  HEADER_SPACE_PX: 84,
  PAGES,
  /** The sections: in the header on a wide screen, in the bar at the bottom on a phone. Each has a colour of its own. */
  NAV_LINKS: [PAGES.TODAY, PAGES.WEATHER, PAGES.AGENDA, PAGES.NEWS, PAGES.MONEY] satisfies readonly NavLink[],
  /** The pages the day opens, and that lead back to it: the day stays the section they are in. */
  SIDE_LINKS: [PAGES.TRIPS, PAGES.HOUSE, PAGES.HEALTH] satisfies readonly NavLink[],
  /** What a tile says while it waits for an assistant at home: the deadlines, the trips and the parcels. */
  PAUSED_WORDS: { lead: 'In pausa,', rest: 'in attesa di un’AI in casa.' },
  /** The pages that wait for an assistant at home, whatever is connected now. */
  PAUSED_LINKS: [PAGES.MONEY, PAGES.HEALTH] satisfies readonly NavLink[],
  /** The deadlines, which are a part of the agenda. */
  DEADLINES_LINK: {
    path: PAGES.AGENDA.path,
    fragment: 'scadenze',
    label: 'Scadenze',
    icon: 'deadlines',
    hue: HUES.AGENDA,
  } satisfies NavLink,
  /** The parcels, which are a part of the page of home. */
  PARCELS_LINK: { ...PAGES.HOUSE, label: 'Pacchi', icon: 'box' } satisfies NavLink,
  /**
   * The tiles of the day, in order: the ones there are in any case, the same with home when it has something to say, and
   * all of them once somebody writes the others.
   */
  TILES: {
    FEW: ['agenda', 'news'],
    FIRST: ['agenda', 'house', 'news'],
    ALL: ['agenda', 'deadlines', 'news', 'trips', 'house'],
  } satisfies Record<string, readonly DayTile[]>,
  /** The colours of the agenda, and of the news. */
  AGENDA_TINT: { hue: HUES.AGENDA, chroma: 1, night: false } satisfies Tint,
  NEWS_TINT: { hue: HUES.NEWS, chroma: 1, night: false, isBright: true } satisfies Tint,
  /** The choices of the theme switch, in its order: Auto follows the system. */
  THEME_OPTIONS: [
    { mode: 'auto', label: 'Auto', icon: 'contrast' },
    { mode: 'light', label: 'Chiaro', icon: 'sun' },
    { mode: 'dark', label: 'Scuro', icon: 'moon' },
  ] satisfies readonly ThemeOption[],
  /** The colour under each page, in its two themes: how light it is, and how much colour it has (`--ground` in styles.css). */
  GROUND: { light: { lightness: 93, colour: 0.034 }, dark: { lightness: 26.5, colour: 0.03 } },
  /** The same, for a page that is yellow. */
  BRIGHT_GROUND: { light: { lightness: 95, colour: 0.058 }, dark: { lightness: 27.5, colour: 0.03 } },
  /** How each weather is called, and drawn; `night` is for the hours without the sun. */
  CONDITIONS: {
    clear: { word: 'sereno', icon: 'sun', night: 'moon', cover: 'open', falls: null },
    partly: { word: 'poche nuvole', icon: 'partly', night: 'cloud', cover: 'open', falls: null },
    shower: { word: 'pioggia leggera', icon: 'shower', night: 'drizzle', cover: 'open', falls: null },
    cloud: { word: 'nuvole', icon: 'cloud', night: 'cloud', cover: 'grey', falls: null },
    drizzle: { word: 'pioggia leggera', icon: 'drizzle', night: 'drizzle', cover: 'grey', falls: 'rain' },
    rain: { word: 'pioggia', icon: 'rain', night: 'rain', cover: 'grey', falls: 'rain' },
    storm: { word: 'temporale', icon: 'storm', night: 'storm', cover: 'grey', falls: 'rain' },
    snow: { word: 'neve', icon: 'snow', night: 'snow', cover: 'grey', falls: 'snow' },
    fog: { word: 'nebbia', icon: 'fog', night: 'fog', cover: 'fog', falls: null },
  } satisfies Record<Condition, ConditionLook>,
  /** The page of the weather: its hours, its days, and what they measure. */
  WEATHER: {
    /** How long an hour of the line stays there once it is let go, in milliseconds: it has six measures to read. */
    PEEK_MS: 5_000,
    /** How many hours the page lists, from the one it is. */
    HOURS_SHOWN: 24,
    /** From this chance on, an hour says how likely it is that something falls, in hundredths. */
    LEAST_CHANCE: 20,
    /** What fills the bar of an hour, in millimetres, and how tall the bar of a few drops is, in hundredths. */
    FULL_BAR_MM: 4,
    LEAST_BAR: 14,
    /** The line of the temperatures takes all its height from this many degrees on: fewer would look like a jump. */
    LEAST_DEGREES: 6,
    /** Where a wind comes from: the north, and the others clockwise from there, as far from one another. */
    NORTH: 'nord',
    WINDS: ['nord-est', 'est', 'sud-est', 'sud', 'sud-ovest', 'ovest', 'nord-ovest'],
    /** How strong the rays of the sun are: none, and then from an UV index on (World Health Organization). */
    NO_RAYS: 'raggi assenti',
    RAYS: [
      { from: 1, word: 'raggi bassi' },
      { from: 3, word: 'raggi moderati' },
      { from: 6, word: 'raggi alti' },
      { from: 8, word: 'raggi molto alti' },
      { from: 11, word: 'raggi estremi' },
    ],
    /** The rays of the sun drawn for it: with all of them lit it is extreme. */
    MOST_RAYS: 11,
    /** How the air is: dry, and then from a humidity on, in hundredths. */
    DRY: 'aria secca',
    DAMP: [
      { from: 40, word: 'né secca né umida' },
      { from: 65, word: 'aria umida' },
      { from: 85, word: 'aria molto umida' },
    ],
    /** What can fall, how it is measured, and in which weathers. */
    FALLS: {
      snow: { id: 'snow', icon: 'snow', name: 'neve', may: 'può nevicare', unit: 'cm', conditions: ['snow'] },
      rain: {
        id: 'rain',
        icon: 'rain',
        name: 'pioggia',
        may: 'può piovere',
        unit: 'mm',
        conditions: ['shower', 'drizzle', 'rain', 'storm'],
      },
    } satisfies Record<WeatherFall['id'], WeatherFall>,
  },
  MOON: {
    /** Its phases that last a day: the new one, and the others, each a quarter of its way around after the one before. */
    NEW: 'Nuova',
    PHASES: ['Primo quarto', 'Piena', 'Ultimo quarto'],
    /** What it does between two of them, before the full one and after it. */
    WAXING: 'Crescente',
    WANING: 'Calante',
    /** How far it goes in a day, in degrees, and in half of one. */
    DEGREES_A_DAY: 12.19,
    HALF_DAY: 6.1,
    /** How many times to look for the full one from nearer: with three it is found to the minute. */
    LOOKS: 3,
  },
  SKY: {
    /** How long the sky keeps the colours of the sunrise, and takes those of the sunset before it. */
    GOLDEN_MS: 40 * 60_000,
    /** The hue of a sky the sun, or the moon, gets through. */
    OPEN_HUES: { dawn: 12, day: 250, dusk: 48, night: 268 } satisfies Record<Light, number>,
    /** The hue of a covered one: without the sun there is no pink and no orange. */
    COVERED_HUES: { dawn: 276, day: 250, dusk: 276, night: 268 } satisfies Record<Light, number>,
    /** How much colour each weather takes away: the greyer it is, the less is left. */
    CHROMA: {
      clear: 1,
      partly: 1,
      shower: 1,
      cloud: 0.8,
      drizzle: 0.75,
      rain: 0.7,
      snow: 0.7,
      storm: 0.6,
      fog: 0.38,
    } satisfies Record<Condition, number>,
  },
  /** The line of the day, from the sunrise to the sunset, in hundredths of its length. */
  DAY_LINE: {
    PARTS: [
      { from: 0, size: 8, hue: 5, tone: 'strong' },
      { from: 8, size: 11, hue: 75, tone: 'gold' },
      { from: 19, size: 62, hue: 250, tone: 'shape' },
      { from: 81, size: 11, hue: 75, tone: 'gold' },
      { from: 92, size: 8, hue: 40, tone: 'strong' },
    ] satisfies readonly LinePart[],
    /** Near the poles, on a day without a sunset or without a sunrise. */
    ALWAYS: [{ from: 0, size: 100, hue: 250, tone: 'shape' }] satisfies readonly LinePart[],
    NEVER: [{ from: 0, size: 100, hue: 268, tone: 'strong' }] satisfies readonly LinePart[],
    /** What the line marks, when it falls or hides the view: the drawing, and how far from one to the next, in pixels. */
    MARKS: {
      clear: null,
      partly: null,
      cloud: null,
      drizzle: { step: 18, path: 'M10.5 4l-3 8' },
      shower: { step: 22, path: 'M12.5 4l-3 8' },
      rain: { step: 12, path: 'M8 4l-3 8' },
      storm: { step: 9, path: 'M6.5 3l-3.5 10' },
      snow: { step: 13, path: 'M6.5 5.2v5.6M4.08 6.6l4.84 2.8M8.92 6.6l-4.84 2.8' },
      fog: { step: 16, path: 'M2 5.5h8M7 10.5h8' },
    } satisfies Record<Condition, { step: number; path: string } | null>,
  },
  AGENDA: {
    /** The days of the week strip, today included. */
    DAYS: 7,
    /** The most dots a day has: beyond, the number would not be read anyway. */
    DOTS: 4,
    /** How many appointments the page of the day lists. */
    SOON: 2,
    /** From this hour on, a day without anything left is an evening. */
    EVENING_MINUTES: 18 * 60,
    /** The longest free time said in hours: beyond, the hour it ends at says more. */
    LONG_FREE_MINUTES: 6 * 60,
    /** The most letters of a title in a sentence, and of the place under it. */
    TITLE_LETTERS: 34,
    WHERE_LETTERS: 60,
    /** Once around the dial: twelve hours. */
    SLICE_MS: 12 * 3_600_000,
    /** What the hours to leave at are made of, under the appointments that have one. */
    DEPARTURES_NOTE: 'Per l’ora di partenza conto il traffico previsto da TomTom, e 10 minuti per parcheggiare.',
    /** What it says when nothing is due. */
    NO_DEADLINES: 'Nessuna scadenza. Dettane una all’assistente.',
  },
  /** The days around today that have a name, from the one before it. */
  NEAR_DAYS: ['ieri', 'oggi', 'domani'],
  /** How a name begins that has its capital letter second, such as `iPad`: at the start of a sentence it stays so. */
  CAPITAL_SECOND: /^\p{Ll}\p{Lu}/u,
  /** The numbers a sentence writes in letters, as they go with «ore» and «notti». */
  NUMBERS_IN_LETTERS: [
    'zero',
    'una',
    'due',
    'tre',
    'quattro',
    'cinque',
    'sei',
    'sette',
    'otto',
    'nove',
    'dieci',
    'undici',
    'dodici',
    'tredici',
    'quattordici',
    'quindici',
    'sedici',
    'diciassette',
    'diciotto',
    'diciannove',
    'venti',
    'ventuno',
    'ventidue',
    'ventitré',
    'ventiquattro',
  ],
  NEWS: {
    /** What the page says when no site is connected, and until one of them answers. */
    NOT_CONNECTED: { lead: 'Nessun sito collegato.', rest: 'Dimmi quali leggi.' },
    WAITING: { lead: 'Le sto raccogliendo,', rest: 'torna tra poco.' },
    /** Why there is nothing then: NEWS.RETRY_MS in the api is the quarter of an hour. */
    WAITING_WHY: 'I tuoi siti non hanno ancora risposto. Finché non lo fa almeno uno, ci riprovo ogni quarto d’ora.',
    /** What it says when the sites have nothing new, and when there is nothing left to read. */
    NOTHING: { lead: 'Niente di nuovo.', rest: 'Ci vediamo domattina.' },
    ALL_READ: { lead: 'Lette tutte.', rest: 'Ci vediamo domattina.' },
    /** The same, on a day with one story alone. */
    ONE_READ: { lead: 'Letta.', rest: 'Ci vediamo domattina.' },
    /** Why there is nothing new: NEWS.FIRST_HOUR in the api is the hour. */
    NOTHING_WHY:
      'Nei siti che hanno risposto non c’è niente che tu non abbia già avuto. Li guardo tutti ogni mattina, dopo le 6.',
    /** How they are chosen without an assistant (choiceOf in the api). */
    RULE: 'Per ora con una regola: in cima quella di cui parlano più siti, quando c’è, poi la più nuova di ogni argomento, a turno, venti al massimo. Di un argomento senza novità arrivano le ultime della settimana, se non le hai già avute. Quando in casa ci sarà un’AI, sceglierà quelle che ti interessano.',
    /** The name of the saved stories, among the days that can be opened. */
    SAVED: 'saved',
    /** What the page says over them, and until there is one. */
    SAVED_TITLE: 'Salvate',
    SAVED_NOTE: 'Restano qui finché non le togli',
    NO_SAVED: 'Ancora nessuna: tocca il segnalibro accanto a una notizia, e la ritrovi qui.',
    /** How fast a person reads. */
    WORDS_A_MINUTE: 200,
    /** How many of the stories read the browser remembers: the ones of all the days the api keeps, NEWS.DAYS_KEPT. */
    READ_KEPT: 300,
  },
  /** From how many days before the last one to cancel a stay it goes on the tile of the trips. */
  CANCEL_NOTICE_DAYS: 2,
  /** Until how many minutes after midnight the night is still the one of the day before: five in the morning. */
  EARLY_MINUTES: 300,
  /** The days whose sun can light a day, from it: the one before, the day itself, and the one after. */
  SUNS_OF_A_DAY: [-1, 0, 1],
  /** What the page of the trips says when there is none. */
  NO_TRIP: { lead: 'Nessun viaggio in vista.', rest: 'Raccontane uno all’assistente.' },
  /** What it says when a trip has begun, and the report is still where the clocks are others. */
  ARRIVAL_HINT: 'Quando arrivi dimmi dove sei, nelle impostazioni: le ore diventano quelle di là.',
  /** The services at home, which a status page watches. */
  HOUSE: {
    /** The most letters of a name in a sentence. */
    NAME_LETTERS: 26,
    /** What the page says when all is well, and when nothing answers. */
    ALL_WELL: { lead: 'Tutto funziona.', rest: 'Non c’è niente da fare.' },
    ALL_DOWN: { lead: 'È tutto fermo.', rest: 'Guarda prima la rete.' },
    /** What the page says when the status page has nothing in it. */
    EMPTY: { lead: 'La pagina di stato è vuota.', rest: 'Aggiungi i servizi da guardare.' },
    /** What the page says when nobody looks at the services any more. */
    ALL_UNWATCHED: { lead: 'Non so come sta casa.', rest: 'Uptime Kuma non controlla più i servizi.' },
    /** What it says of a service that is neither well nor down, in the order it says it. */
    QUIET: [
      { state: 'maintenance', words: 'in manutenzione' },
      { state: 'unwatched', words: 'senza controlli' },
    ],
    /** The windows of the house until somebody says how many they are. */
    WINDOWS: 4,
  },
  PARCELS: {
    /** How far a parcel is, in order, and how the page says it: its road has a bar for each. */
    STEPS: {
      ordered: 'Ordinato',
      sent: 'In viaggio',
      out: 'In consegna',
      ready: 'Pronto da ritirare',
    } satisfies Record<Parcel['step'], string>,
    /** The most letters of their names in a sentence. */
    NAMES_LETTERS: 60,
    /** What the page says when none is on its way: in its list, and at its top when home has nothing else to say. */
    NONE: 'Nessun pacco in arrivo. L’assistente può cercarli nelle tue mail.',
    NOTHING: { lead: 'Nessun pacco in arrivo.', rest: 'Niente da aspettare.' },
  },
  NO_HEADLINE,
  /** The sky over the question «where are you?», on the first day. */
  FIRST_SKY,
  /** What the page of the weather shows until there is a report, of a place. */
  FIRST_MOMENT: {
    sky: FIRST_SKY,
    degrees: undefined,
    highLow: undefined,
    words: NO_HEADLINE,
    reading: '',
    spoken: '',
    measures: [],
  } satisfies WeatherMoment,
  /** What a page says when something does not load. */
  LOAD_PROBLEMS: {
    offline: { title: 'Non arrivo al server.', text: 'Controlla la connessione e riprova.' },
    'signed-out': { title: 'L’accesso è scaduto.', text: 'Entra di nuovo e torni qui.' },
    missing: { title: 'Qui non c’è niente.', text: 'Quello che cerchi non esiste, o ha cambiato indirizzo.' },
    failed: { title: 'Qualcosa non ha funzionato.', text: 'Il server ha risposto con un errore. Riprova tra poco.' },
  } satisfies Record<LoadProblem, { title: string; text: string }>,
  /** Why there is no notice to ask for on a device, in the settings. */
  NOTICE_TEXTS: {
    ready: '',
    install: 'Su iPhone arrivano solo all’app installata: tocca Condividi, poi «Aggiungi alla schermata Home».',
    blocked: 'Gli avvisi sono bloccati: riattivali per report nelle impostazioni del telefono o del browser.',
    unsupported: 'Questo browser non riceve avvisi.',
  } satisfies Record<NoticeState, string>,
  /** What they say when the browser has no address to receive them at. */
  NOTICE_NO_ADDRESS: 'Gli avvisi non si attivano: controlla la connessione e riprova.',
} as const;
