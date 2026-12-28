import type {
  Condition,
  ConditionLook,
  IconName,
  Light,
  LinePart,
  LoadProblem,
  NavLink,
  NoticeState,
  NoticeWishes,
  Parcel,
  ShoppingItem,
  Sky,
  ThemeOption,
  Tint,
} from '@models';

/** The hue of each page, on the wheel of oklch; the one of the day changes with the sky. */
const HUES = { DAY: 250, AGENDA: 305, NEWS: 95, TRIPS: 205, HOUSE: 55, KITCHEN: 130 } as const;

/** The pages, by what they are of: the sections, and the ones a tile of the day opens. */
const PAGES = {
  TODAY: { path: '/oggi', label: 'Oggi', icon: 'sun', hue: HUES.DAY },
  AGENDA: { path: '/agenda', label: 'Agenda', icon: 'calendar', hue: HUES.AGENDA, opening: 'opening-agenda' },
  NEWS: { path: '/notizie', label: 'Notizie', icon: 'news', hue: HUES.NEWS, isBright: true, opening: 'opening-news' },
  TRIPS: { path: '/oggi/viaggi', label: 'Viaggi', icon: 'plane', hue: HUES.TRIPS, opening: 'opening-trips' },
  HOUSE: { path: '/oggi/casa', label: 'Casa', icon: 'home', hue: HUES.HOUSE, opening: 'opening-house' },
  KITCHEN: { path: '/oggi/cena', label: 'Cena', icon: 'kitchen', hue: HUES.KITCHEN, opening: 'opening-kitchen' },
} as const satisfies Record<string, NavLink>;

/**
 * The client's fixed values: the same on every device. Every fixed value is here, even one that a single file reads, so
 * each file holds one kind of thing: the architecture spec fails on a fixed value declared anywhere else.
 */
export const CONSTANTS = {
  /** Where the chosen theme is saved in the browser; public/theme.js reads the same key before the first paint. */
  THEME_STORAGE_KEY: 'report.theme',
  /** Where the browser keeps the last report, with the ticks still to send: it is what is read without a network. */
  REPORT_STORAGE_KEY: 'report.last',
  /** Where the browser keeps which stories of the news have been read. */
  READ_STORAGE_KEY: 'report.read',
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
  /** What a person is in the middle of: an open sheet, an open story, or a field with something written in it. */
  BUSY_WITH: 'dialog[open], details[open], input[type=search]:not(:placeholder-shown)',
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
  /** How long the hour shown by dragging the day line stays, once it is let go, in milliseconds. */
  PEEK_MS: 1_400,
  /** The time the morning notice is proposed at. */
  NOTICE_TIME: '07:30',
  /** How far from the top a part of a page stops, under the header that stays there, in pixels. */
  HEADER_SPACE_PX: 84,
  PAGES,
  /** The sections: in the header on a wide screen, in the bar at the bottom on a phone. Each has a colour of its own. */
  NAV_LINKS: [PAGES.TODAY, PAGES.AGENDA, PAGES.NEWS] satisfies readonly NavLink[],
  /** The pages a tile of the day opens, and that lead back to it: the day stays the section they are in. */
  SIDE_LINKS: [PAGES.TRIPS, PAGES.HOUSE, PAGES.KITCHEN] satisfies readonly NavLink[],
  /** The deadlines, which are a part of the agenda. */
  DEADLINES_LINK: {
    path: PAGES.AGENDA.path,
    fragment: 'scadenze',
    label: 'Scadenze',
    icon: 'deadlines',
    hue: HUES.AGENDA,
  } satisfies NavLink,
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
  /** From this chance on, an hour says how likely it is that something falls, in hundredths. */
  LEAST_CHANCE: 20,
  /** How many hours the page of the day lists, from the one it is. */
  HOURS_SHOWN: 12,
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
    /** What the page says when no site is connected, and until the first time the sites are asked. */
    NOT_CONNECTED: { lead: 'Nessun sito collegato.', rest: 'Dimmi quali leggi.' },
    WAITING: { lead: 'Le sto raccogliendo,', rest: 'torna tra poco.' },
    /** What it says when the sites have nothing new, and when there is nothing left to read. */
    NOTHING: { lead: 'Niente di nuovo.', rest: 'Ci vediamo domattina.' },
    ALL_READ: { lead: 'Lette tutte.', rest: 'Ci vediamo domattina.' },
    /** The same, on a day with one story alone. */
    ONE_READ: { lead: 'Letta.', rest: 'Ci vediamo domattina.' },
    /** How fast a person reads. */
    WORDS_A_MINUTE: 200,
    /** How many of the stories read the browser remembers: many more than a day has. */
    READ_KEPT: 60,
  },
  /** The lines of the newspaper drawn for the news, one for each story: where each starts, and how long it is. */
  PAPER_LINES: [
    { x: 70, y: 72, width: 78 },
    { x: 70, y: 88.5, width: 58 },
    { x: 70, y: 105, width: 70 },
    { x: 14, y: 123, width: 134 },
    { x: 14, y: 139, width: 96 },
  ],
  /** From how many days before the last one to cancel a stay it goes on the tile of the trips. */
  CANCEL_NOTICE_DAYS: 2,
  /** Until how many minutes after midnight the night is still the one of the day before: five in the morning. */
  EARLY_MINUTES: 300,
  /** The days whose sun can light a day, from it: the one before, the day itself, and the one after. */
  SUNS_OF_A_DAY: [-1, 0, 1],
  /** What the page of the trips says when there is none. */
  NO_TRIP: { lead: 'Nessun viaggio in vista.', rest: 'Raccontane uno a Claude.' },
  /** The stars over the horizon drawn for the trips, by night. */
  HORIZON_STARS: [
    { x: 58, y: 84, radius: 2 },
    { x: 110, y: 62, radius: 1.6 },
    { x: 206, y: 56, radius: 2 },
    { x: 300, y: 58, radius: 1.6 },
    { x: 312, y: 84, radius: 1.6 },
  ],
  /** The services at home, which a status page watches. */
  HOUSE: {
    /** The most letters of a name in a sentence. */
    NAME_LETTERS: 26,
    /** What the page says when all is well, and when nothing answers. */
    ALL_WELL: { lead: 'Tutto funziona.', rest: 'Non c’è niente da fare.' },
    ALL_DOWN: { lead: 'È tutto fermo.', rest: 'Guarda prima la rete.' },
    /** What the page says when no status page is connected, and when the one connected has nothing in it. */
    NOT_CONNECTED: { lead: 'Casa non è collegata.', rest: 'Serve una pagina di stato.' },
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
  KITCHEN: {
    /** What the page says when menu is not connected, and when nothing is planned for the evening. */
    NOT_CONNECTED: { lead: 'Cena non è collegata.', rest: 'Serve l’app menu.' },
    NOT_PLANNED: 'Stasera si improvvisa.',
    /** And when nobody knows, because menu does not answer. */
    UNKNOWN: 'Non so cosa si mangia.',
    /** What it says of the next days, when nothing is planned for them and when nobody knows. */
    NOTHING_AHEAD: 'Per i prossimi giorni non c’è ancora niente.',
    UNKNOWN_AHEAD: 'Dei prossimi giorni non so ancora niente.',
    /** How many days the plan has, from the first one menu told of. */
    DAYS: 7,
    /** The minute of the day after which the lunch of today is over. */
    LUNCH_ENDS: 15 * 60,
    /** The most letters of the main dish in the sentence, and of what goes with it next to its time. */
    DISH_LETTERS: 48,
    SIDES_LETTERS: 44,
    /** The parts of a shop, in the order of the list, and how menu calls them. */
    PLACES: {
      produce: { title: 'Frutta e verdura', icon: 'carrot' },
      dairy_and_eggs: { title: 'Latticini, formaggi e uova', icon: 'egg' },
      shelf: { title: 'Scaffale', icon: 'basket' },
      meat_and_fish: { title: 'Carne e pesce', icon: 'fish' },
      asian_shop: { title: 'Negozio asiatico', icon: 'bowl' },
    } satisfies Partial<Record<ShoppingItem['aisle'], { title: string; icon: IconName }>>,
    /** Where to look for what is usually at home, before it is bought. */
    AT_HOME: { title: 'Da controllare in casa', icon: 'home' },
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
  },
  /** The front of the house: where its windows can be, the part of its place each takes, and the widest one. */
  FACADE: { LEFT: 84, TOP: 97, WIDTH: 56, HEIGHT: 52, SHARE: 8 / 13, WIDEST: 24 },
  /** The lines of the sheet drawn for the deadlines: how far down each is, and how long. */
  CHECKLIST_LINES: [
    { y: 87, width: 42 },
    { y: 109, width: 32 },
    { y: 131, width: 45 },
    { y: 153, width: 36 },
  ],
  /** What the page of the day says of a sky nobody knows: the api asks for it again by itself. */
  NO_HEADLINE: { lead: 'Il cielo non risponde,', rest: 'riprovo tra poco.' },
  /** The sky over the question «where are you?», on the first day: a good one, as nobody knows the real one. */
  FIRST_SKY: { condition: 'clear', light: 'day', way: 0.5, hue: 250, chroma: 1, night: false } satisfies Sky,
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
  /** The drawings of the scene of the sky; positions in hundredths of its width, the rest in pixels. */
  SCENE: {
    /** The drops of the rain: the first ones cover a phone, the others fill the gaps of a wide screen. */
    DROPS: 72,
    PHONE_DROPS: 46,
    /** The radius of the shade over the moon, a little more than its disc's, or the edge would show around it. */
    MOON_SHADE_RADIUS: 29.6,
    /** `x`, `y`, how far along its fall it starts, and the size. */
    FLAKES: [
      [5, 4, 0, 11],
      [12, 12, 0.38, 9],
      [19, 0, 0.77, 12],
      [27, 9, 0.15, 9],
      [34, 3, 0.54, 11],
      [42, 14, 0.92, 9],
      [49, 6, 0.31, 12],
      [57, 0, 0.69, 9],
      [64, 11, 0.08, 11],
      [72, 4, 0.46, 9],
      [80, 13, 0.85, 12],
      [88, 2, 0.23, 9],
      [95, 8, 0.62, 11],
    ],
    /** The bands of the fog: `x`, `y` in two-hundredths of the height, the width in hundredths, the height. */
    BANDS: [
      [-8, 18, 50, 15],
      [34, 32, 76, 20],
      [-10, 56, 68, 22],
      [60, 74, 52, 16],
      [-14, 92, 60, 19],
      [22, 110, 90, 25],
      [58, 142, 54, 18],
      [-8, 150, 72, 22],
      [36, 178, 74, 15],
    ],
    /** `x`, `y` and the size. */
    STARS: [
      [8, 34, 4],
      [19, 74, 3],
      [31, 26, 5],
      [40, 98, 3],
      [53, 30, 4],
      [64, 18, 3],
      [58, 104, 4],
      [70, 62, 3],
      [80, 36, 5],
      [91, 66, 3],
      [76, 112, 4],
      [88, 130, 3],
      [12, 128, 4],
      [27, 146, 3],
      [66, 152, 3],
    ],
    /** The reflections of a bright sun: how far along the line that starts from it, the radius, whether it is warm. */
    GHOSTS: [
      { along: -0.42, radius: 9, warm: false },
      { along: 0.42, radius: 7, warm: true },
      { along: 0.58, radius: 16, warm: false },
      { along: 0.74, radius: 5, warm: true },
      { along: 0.94, radius: 23, warm: false },
    ],
  },
  /** The drawings of the icons, on a square of 24 (Tabler Icons, MIT; `shower`, `drizzle` and `storm` redrawn). */
  ICONS: {
    sun: 'M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0M3 12h1m8-9v1m8 8h1m-9 8v1M5.6 5.6l.7.7m12.1-.7l-.7.7m0 11.4l.7.7m-12.1-.7l-.7.7',
    moon: 'M12 3h.393a7.5 7.5 0 0 0 7.92 12.446A9 9 0 1 1 12 2.992z',
    partly:
      'M12 3v1M18.4 5.6l-.7.7M21 12h-1M5.6 5.6l.7.7M8.2 10.2a4 4 0 0 1 7.6 1.1M7.5 20a3.5 3.5 0 0 1 0-7a4.3 4.3 0 0 1 8.2 1h.8a3 3 0 0 1 0 6z',
    cloud:
      'M6.657 18C4.085 18 2 15.993 2 13.517s2.085-4.482 4.657-4.482c.393-1.762 1.794-3.2 3.675-3.773s3.956-.193 5.444 1c1.488 1.19 2.162 3.007 1.77 4.769h.99c1.913 0 3.464 1.56 3.464 3.486S20.449 18 18.535 18z',
    drizzle: 'M7 18a4.6 4.4 0 0 1 0-9a5 4.5 0 0 1 11 2h1a3.5 3.5 0 0 1 0 7M10.5 15l-.5 2M14.5 17.5l-.5 2',
    shower:
      'M12 2v1M18.4 4.6l-.7.7M21 11h-1M5.6 4.6l.7.7M8.2 9.2a4 4 0 0 1 7.6 1.1M7.5 17.5a3 3 0 0 1 0-6a4.3 3.9 0 0 1 8.2.9h.8a2.55 2.55 0 0 1 0 5.1zM10 20.5L9.5 22M14.5 20.5L14 22',
    rain: 'M7 18a4.6 4.4 0 0 1 0-9a5 4.5 0 0 1 11 2h1a3.5 3.5 0 0 1 0 7M11 13v2m0 3v2m4-5v2m0 3v2',
    storm: 'M7 18a4.6 4.4 0 0 1 0-9a5 4.5 0 0 1 11 2h1a3.5 3.5 0 0 1 0 7h-1M13 14l-2 4h3l-2 4',
    snow: 'M7 18a4.6 4.4 0 0 1 0-9a5 4.5 0 0 1 11 2h1a3.5 3.5 0 0 1 0 7M11 15v.01m0 3v.01m0 3v.01m4-4v.01m0 3v.01',
    fog: 'M5 5h3m4 0h9M3 10h11m4 0h1M5 15h5m4 0h7M3 20h9m4 0h3',
    calendar:
      'M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM16 3v4M8 3v4M4 11h16M11 15h1M12 15v3',
    deadlines: 'M3.5 5.5L5 7l2.5-2.5M3.5 11.5L5 13l2.5-2.5M3.5 17.5L5 19l2.5-2.5M11 6h9M11 12h9M11 18h9',
    news: 'M16 6h3a1 1 0 0 1 1 1v11a2 2 0 0 1-4 0V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v12a3 3 0 0 0 3 3h11M8 8h4M8 12h4M8 16h4',
    tune: 'M12 6a2 2 0 1 0 4 0a2 2 0 1 0-4 0M4 6h8M16 6h4M6 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0M4 12h2M10 12h10M15 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0M4 18h11M19 18h1',
    close: 'M18 6L6 18M6 6l12 12',
    search: 'M3 10a7 7 0 1 0 14 0a7 7 0 1 0-14 0M21 21l-6-6',
    contrast: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M12 3v18M12 9l4.65-4.65M12 14.3l7.37-7.37M12 19.6l8.85-8.85',
    back: 'M5 12h14M5 12l6 6M5 12l6-6',
    plane: 'M16 10h4a2 2 0 0 1 0 4h-4l-4 7H9l2-7H7l-2 2H2l2-4l-2-4h3l2 2h4L9 3h3z',
    car: 'M5 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0M15 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0M5 17H3v-6l2-5h9l4 5h1a2 2 0 0 1 2 2v4h-2m-4 0H9m-6-6h15m-6 0V6',
    bed: 'M5 9a2 2 0 1 0 4 0a2 2 0 1 0-4 0M22 17v-3H2M2 8v9M12 14h10v-2a3 3 0 0 0-3-3h-7z',
    note: 'M13 20l7-7M13 20v-6a1 1 0 0 1 1-1h6V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2z',
    home: 'M5 12H3l9-9l9 9h-2M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7M9 21v-6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v6',
    kitchen: 'M19 3v12h-5c-.023-3.681 .184-7.406 5-12m0 12v6h-1v-3m-10-14v17m-3-17v3a3 3 0 1 0 6 0v-3',
    carrot:
      'M3 21s9.834-3.489 12.684-6.34a4.487 4.487 0 0 0 0-6.344a4.483 4.483 0 0 0-6.342 0c-2.86 2.861-6.347 12.689-6.347 12.689l.005-.005M9 13l-1.5-1.5M16 14l-2-2M22 8s-1.14-2-3-2c-1.406 0-3 2-3 2s1.14 2 3 2s3-2 3-2M16 2s-2 1.14-2 3s2 3 2 3s2-1.577 2-3c0-1.86-2-3-2-3',
    egg: 'M19 14.083c0 4.154-2.966 6.74-7 6.917c-4.2 0-7-2.763-7-6.917c0-5.538 3.5-11.09 7-11.083c3.5 .007 7 5.545 7 11.083',
    basket:
      'M10 14a2 2 0 1 0 4 0a2 2 0 0 0-4 0M5.001 8h13.999a2 2 0 0 1 1.977 2.304l-1.255 7.152a3 3 0 0 1-2.966 2.544h-9.512a3 3 0 0 1-2.965-2.544l-1.255-7.152a2 2 0 0 1 1.977-2.304M17 10l-2-6M7 10l2-6',
    fish: 'M16.69 7.44a6.973 6.973 0 0 0-1.69 4.56c0 1.747 .64 3.345 1.699 4.571M2 9.504c7.715 8.647 14.75 10.265 20 2.498c-5.25-7.761-12.285-6.142-20 2.504M18 11v.01M11.5 10.5c-.667 1-.667 2 0 3',
    bowl: 'M4 11h16a1 1 0 0 1 1 1v.5c0 1.5-2.517 5.573-4 6.5v1a1 1 0 0 1-1 1h-8a1 1 0 0 1-1-1v-1c-1.687-1.054-4-5-4-6.5v-.5a1 1 0 0 1 1-1zM19 7l-14 1M19 2l-14 3',
    window: 'M12 3c-3.866 0-7 3.272-7 7v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V10c0-3.728-3.134-7-7-7M5 13h14M12 3v18',
    out: 'M17 7L7 17M8 7h9v9',
    down: 'M6 9l6 6l6-6',
    offline:
      'M12 18h.01M9.172 15.172a4 4 0 0 1 5.656 0M6.343 12.343a7.963 7.963 0 0 1 3.864-2.14m4.163.155a7.965 7.965 0 0 1 3.287 2M3.515 9.515A12 12 0 0 1 7.059 7.06m3.101-.92a12 12 0 0 1 10.325 3.374M3 3l18 18',
  } satisfies Record<IconName, string>,
} as const;
