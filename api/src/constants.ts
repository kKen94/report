/**
 * How long Postgres lets one statement run before cancelling it, so a stuck query cannot hold a connection forever. It
 * holds for the migrations too, which on this app's tables take milliseconds.
 */
const STATEMENT_TIMEOUT_MS = 15_000;

/** An hour, in milliseconds. */
const HOUR_MS = 3_600_000;

/**
 * The api's fixed values: the same in every environment, so they are not configuration (that is in configs/). Every
 * fixed value is here, even one that a single file reads, so each file holds one kind of thing: the architecture spec
 * fails on a fixed value declared anywhere else.
 */
export const CONSTANTS = {
  /** Every HTTP route starts here; `/mcp` and the client's pages are outside it. */
  API_PREFIX: '/api',
  /** The language of what the app and the notices say. */
  LOCALE: 'it-IT',
  /** How long they last, in milliseconds. */
  SECOND_MS: 1_000,
  MINUTE_MS: 60_000,
  HOUR_MS,
  /**
   * Where a site keeps its metadata (RFC 8615), which is never a page of the client: whoever looks there for an OAuth
   * login, as an assistant does after a 401 from the MCP server, gets the api's 404 from the app, never its page.
   */
  WELL_KNOWN_PREFIX: '/.well-known',
  /** The MCP server, the way in of an assistant: the program with an AI that writes what the app shows. */
  MCP: {
    /** Its path, outside the api's prefix: the client's pages never answer under it. */
    PATH: '/mcp',
    /** The name the server gives itself, beside the running version. */
    SERVER_NAME: 'report',
    /** The token the callers send in `Authorization: Bearer <token>`, never in the URL, which ends up in logs. */
    TOKEN: {
      /** The shortest token the api takes: `openssl rand -hex 32` gives 64 characters. */
      MIN_LENGTH: 32,
      /** The characters a bearer token may have (RFC 6750, `b64token`). */
      PATTERN: /^[\w.~+/-]+=*$/,
      /** An `Authorization` header that carries a bearer token: the scheme's case does not count (RFC 9110). */
      HEADER: /^bearer +(\S+)$/i,
      /** The line breaks at the end of the token's file, which are not part of the token: `openssl … > file` adds one. */
      FILE_LINE_BREAKS: /[\r\n]+$/,
      /** The challenge a 401 carries, as RFC 9110 asks: the token goes in this scheme. */
      CHALLENGE: 'Bearer',
    },
    /** The largest request body the server reads: 1 MiB, the limit of the api's JSON bodies too. A larger one is a 413. */
    MAX_BODY_BYTES: 1_048_576,
    /**
     * The cache rule of every answer: each one answers a single call, so no cache keeps it, and no proxy changes it,
     * since one that compresses a stream of events holds them back.
     */
    CACHE_CONTROL: 'no-store, no-transform',
    /** What a tool's error adds to its message, so the assistant knows whether calling again can help. */
    ERROR_HINTS: {
      /** The call was refused, a 4xx: the same arguments get the same answer. */
      REQUEST: 'Change the arguments before calling the tool again.',
      /** The server failed, a 5xx: it can pass. */
      SERVER: 'The failure is on the server’s side: try again in a minute.',
    },
  },
  /** How the api serves the client's build (middlewares/client.middleware.ts). */
  CLIENT_FILES: {
    /** The page a navigation to any client route gets: the Angular router takes it from there. */
    INDEX: '/index.html',
    /**
     * What a page may load, and from where: the app's own files, from its own address. Whatever a text of a stranger could
     * bring in, the browser refuses. Beside `'self'`, `script-src` gets the scripts written inside the page. The styles
     * can be inline: Angular writes the ones of a component in the page, and the templates have some of their own.
     */
    PAGE_POLICY: {
      'default-src': "'none'",
      'script-src': "'self'",
      'style-src': "'self' 'unsafe-inline'",
      'font-src': "'self'",
      'img-src': "'self'",
      'connect-src': "'self'",
      'manifest-src': "'self'",
      'worker-src': "'self'",
      'base-uri': "'self'",
      'form-action': "'self'",
      'frame-ancestors': "'none'",
    },
    /** A script written inside a page, instead of being in a file of its own. */
    INLINE_SCRIPT: /<script(?![^>]*\ssrc=)[^>]*>(.*?)<\/script>/gis,
    /**
     * The files the client's build names after their content (`outputHashing`): the scripts (`main-2FLNKUW7.js`,
     * `chunk-BwYTH-US.js`), the global styles and what they load from `media/`, such as the fonts. New content gets a
     * new name, so a browser may keep them without asking again. The hash is 8 characters or more, of base64url
     * (letters of both cases, digits, `-` and `_`). Every other file, such as those copied from `public/`, keeps its
     * name from one version to the next.
     */
    HASHED_PATH: /^\/(?:(?:main|polyfills|styles|chunk)-[\w-]{8,}\.(?:css|js)|media\/[^/]+-[\w-]{8,}\.\w+)$/,
    /** For a hashed file: kept for a year, never asked for again. */
    CACHE_IMMUTABLE: 'public, max-age=31536000, immutable',
    /**
     * For every other file (index.html, the service worker and its ngsw.json, the manifest, the icons): the browser
     * asks each time whether it changed, and the ETag lets the answer be a 304 without a body. A release reaches the
     * service worker this way.
     */
    CACHE_REVALIDATE: 'no-cache',
    /** The types of the files the client's build writes. Any other file is sent as bytes, with a warning at start. */
    CONTENT_TYPES: {
      '.css': 'text/css; charset=utf-8',
      '.html': 'text/html; charset=utf-8',
      '.ico': 'image/x-icon',
      '.js': 'text/javascript; charset=utf-8',
      '.json': 'application/json; charset=utf-8',
      '.png': 'image/png',
      '.svg': 'image/svg+xml',
      '.txt': 'text/plain; charset=utf-8',
      '.webmanifest': 'application/manifest+json; charset=utf-8',
      '.woff2': 'font/woff2',
    } as Readonly<Record<string, string>>,
    /** The type of a file whose extension is not above. */
    UNKNOWN_TYPE: 'application/octet-stream',
  },
  /**
   * The cache rule of every error answer and of the api's data: never kept, by the browser, the service worker or a
   * cache on the way. So a 404 for a file the next release adds, or a 503 while the database restarts, does not outlive
   * the moment, and a deadline the assistant has just written shows on the next reading.
   */
  CACHE_NEVER: 'no-store',
  /** The header that carries a request's id: read from the caller when it is well formed, always sent back. */
  REQUEST_ID_HEADER: 'X-Request-Id',
  /**
   * Carries the release every answer of the api comes from. The app's page carries its own: when the two differ another
   * release is out, and the app starts again on it by itself (client/README.md, "Installation").
   */
  RELEASE_HEADER: 'X-Release',
  /**
   * What Koa and the router leave when nothing answers a request: a 404 for the path, a 405 for its method, a 501 for a
   * method no route uses. For the caller they are one thing: it does not exist.
   */
  UNANSWERED_STATUSES: [404, 405, 501],
  /** A caller's request id is kept only when it looks like one: 8 to 64 letters, digits and dashes. */
  REQUEST_ID_PATTERN: /^[A-Za-z0-9-]{8,64}$/,
  /** How long a shutdown waits for the open requests: less than the 10 seconds Docker waits before killing. */
  SHUTDOWN_TIMEOUT_MS: 8_000,
  /** What the api asks of the services outside, and how long it waits for them. */
  OUTSIDE: {
    /** How long a request may take, from the first packet to the last byte: a phone is often waiting for it. */
    TIMEOUT_MS: 10_000,
    /** The longest answer the api reads, 20 MB: a calendar of many years is a few of them. */
    MAX_BYTES: 20_000_000,
    /** How the api calls itself: a name that says nothing about who runs it. */
    USER_AGENT: 'report/1.0',
    /** Where an answer says how its text is written: in its type, or in the first line of an XML, this long at most. */
    CHARSET: /\bcharset\s*=\s*"?([\w:.-]+)/i,
    XML_ENCODING: /^\W*<\?xml\b[^>]*?\bencoding\s*=\s*["']([\w:.-]+)["']/,
    XML_LINE_BYTES: 200,
    /** How many times an answer may send the api elsewhere. */
    MAX_HOPS: 5,
    /** The addresses that are not of the web: of this machine, of the network it is in, or of nobody. */
    NOT_ON_THE_WEB: [
      { net: '0.0.0.0', prefix: 8, family: 'ipv4' },
      { net: '10.0.0.0', prefix: 8, family: 'ipv4' },
      { net: '100.64.0.0', prefix: 10, family: 'ipv4' },
      { net: '127.0.0.0', prefix: 8, family: 'ipv4' },
      { net: '169.254.0.0', prefix: 16, family: 'ipv4' },
      { net: '172.16.0.0', prefix: 12, family: 'ipv4' },
      { net: '192.168.0.0', prefix: 16, family: 'ipv4' },
      { net: '::', prefix: 127, family: 'ipv6' },
      { net: 'fc00::', prefix: 7, family: 'ipv6' },
      { net: 'fe80::', prefix: 10, family: 'ipv6' },
    ],
  },
  /** The places the report can be written for. */
  PLACES: {
    /** How many a search gives. */
    FOUND: 6,
    /** What GeoNames calls a country or a region: only a point in its middle, where nobody arrives. */
    AREAS: /^(?:PCL|ADM)/,
    /** The longest name to look for. */
    NAME_LENGTH: 100,
    /** How many of the places chosen before are kept at hand. */
    RECENT: 5,
    /** The point the person's device is at, which nobody has looked for by its name. */
    HERE: {
      /** What it is called until somebody says how. */
      NAME: 'qui',
      /** How many points a degree has, for what is kept and for what goes outside: one in a kilometre, more or less. */
      PER_DEGREE: 100,
      /** Who is nearer than this to where they were, in kilometres, has not moved. */
      STILL_KM: 2,
    },
  },
  /** How the point somebody is in is called, which Photon reads in OpenStreetMap (https://photon.komoot.io). */
  NAMES: {
    URL: 'https://photon.komoot.io/reverse',
    /** How long the requests for a name may take in all, and the longest answer the api reads, 100 kB: each is one thing. */
    TIMEOUT_MS: 5_000,
    MAX_BYTES: 100_000,
    /** What has a name far from the towns, and how near it has to be, in kilometres. */
    KINDS: ['city', 'district', 'locality'] as readonly string[],
    NEAR_KM: 3,
    /** What it is asked in: the names the people there use, or the English ones when these letters are not theirs. */
    LANGUAGES: { THERE: 'default', ELSEWHERE: 'en' },
    LETTERS: /\p{Script=Latin}/u,
  },
  /** The weather, which Open-Meteo forecasts (https://open-meteo.com/en/docs). */
  WEATHER: {
    FORECAST_URL: 'https://api.open-meteo.com/v1/forecast',
    SEARCH_URL: 'https://geocoding-api.open-meteo.com/v1/search',
    PLACE_URL: 'https://geocoding-api.open-meteo.com/v1/get',
    /** What it answers with when no place has the number it is asked for. */
    UNKNOWN_PLACE_STATUS: 400,
    /** What the sky does, from the best to the worst for who is outside; the drawings of the app are one for each. */
    CONDITIONS: ['clear', 'partly', 'cloud', 'drizzle', 'shower', 'rain', 'storm', 'snow', 'fog'],
    /** Whether the sun rises and sets, or is up all day, or all night. */
    DAYLIGHTS: ['sun', 'always', 'never'],
    /** How many days are asked for, today included: the report has them all, with their hours. */
    DAYS: 7,
    /** From the beginning of a day of the forecast to its noon, more or less an hour when the clocks change. */
    NOON_MS: 12 * HOUR_MS,
    /**
     * What each WMO code means here, but for a light rain: that is a `shower` when the sun gets through, a `drizzle`
     * when it does not (`LIGHT_RAIN`).
     */
    CODES: {
      0: 'clear',
      1: 'clear',
      2: 'partly',
      3: 'cloud',
      45: 'fog',
      48: 'fog',
      55: 'rain',
      57: 'rain',
      63: 'rain',
      65: 'rain',
      67: 'rain',
      71: 'snow',
      73: 'snow',
      75: 'snow',
      77: 'snow',
      81: 'rain',
      82: 'rain',
      85: 'snow',
      86: 'snow',
      95: 'storm',
      96: 'storm',
      99: 'storm',
    } as Readonly<Record<number, 'clear' | 'partly' | 'cloud' | 'fog' | 'rain' | 'snow' | 'storm'>>,
    LIGHT_RAIN: {
      /** The codes of a light rain, or of a drizzle. */
      CODES: [51, 53, 56, 61, 66, 80],
      /** Under this chance, in hundredths, it is not worth a word: the sky is as its clouds have it. */
      MIN_CHANCE: 20,
    },
    /** How much of the sky the clouds cover, in hundredths, up to which it is of that kind. */
    CLOUDS: { CLEAR: 25, PARTLY: 85 },
    /** The hours, there, a day's word is made of: from 7 to 21, when people are outside. */
    DAYTIME: { FROM: 7, TO: 21 },
    /** How many hours of the daytime it takes for the day to be called after them. */
    DAY_WORD: { SNOW: 2, RAIN: 2, WET: 3, FOG: 5, WIND: 2 },
  },
  /**
   * The weather stations around the place, which Meteo-Hub gathers (https://meteohub.agenziaitaliameteo.it), and how much
   * they put right the temperatures of the forecast. The numbers come from a week of real measures, in ten parts of
   * Italy (docs/adr/0015-temperatures-put-right-by-the-stations-around.md).
   */
  STATIONS: {
    URL: 'https://meteohub.agenziaitaliameteo.it/api/observations',
    /** What is asked for: the temperature of the air, as it is at a moment, under an open licence. */
    MEASURES: 'product:B12101;timerange:254,0,0;license:CCBY_COMPLIANT',
    /** The stretch of map its stations are in, in degrees: Italy, and what is around it. */
    AREA: { SOUTH: 35, NORTH: 47.5, WEST: 6, EAST: 19 },
    /** The longest answer the api reads, 1 MB: the stations around a town are a few dozens of kB. */
    MAX_BYTES: 1_000_000,
    /** How long each request may take: the forecast is good without them too, and somebody may be waiting for it. */
    TIMEOUT_MS: 3_000,
    /** The oldest measure that says something of now: the volunteers' stations tell theirs once an hour. */
    MAX_AGE_MS: 2 * HOUR_MS,
    /** How many hours of the forecast are asked for at each station: the ones its measure can be in. */
    HOURS: { PAST: 3, NEXT: 2 },
    /** How far a station can be, in kilometres, and how many are asked about at most: each is a request to Open-Meteo. */
    RADIUS_KM: 25,
    MOST: 12,
    /** How many have to agree: one or two can both be wrong. */
    FEWEST: 3,
    /** The zero of the Celsius degrees, in kelvins. */
    ZERO_KELVINS: 273.15,
    /** No forecast is wrong by more degrees than these: a station that says so is broken, or speaks of something else. */
    MOST_DEGREES: 10,
    /** One that is this many times farther from the others than they are from each other is left out, over a degree. */
    SPREADS: 4.45,
    LEAST_SPREAD: 1,
    /** How far away, and how much higher or lower, in metres, a station has to be to count about a third. */
    REACH_KM: 6,
    REACH_M: 100,
    /** How much the forecast is believed against them, as if it were one more station of this weight. */
    DOUBT: 0.15,
    /** In how long what they say loses two thirds of its worth. */
    FADING_MS: 6 * HOUR_MS,
    /** How long the last correction is good for when the stations do not answer. */
    LASTS_MS: 3 * HOUR_MS,
  },
  /** How long a degree of latitude is, in kilometres. */
  DEGREE_KM: 111.2,
  /** When to leave for the appointments, by car, which TomTom says (https://docs.tomtom.com). */
  DEPARTURES: {
    /** Where an address is, and how long it takes from a point to another one. */
    ADDRESSES_URL: 'https://api.tomtom.com/search/2/geocode/',
    ROUTES_URL: 'https://api.tomtom.com/routing/1/calculateRoute/',
    /** How long each request may take, and the longest answer the api reads, 1 MB: it asks for no map. */
    TIMEOUT_MS: 5_000,
    MAX_BYTES: 1_000_000,
    /** What looks like an address in a calendar: it has a number in it, of the house or of the town, and is not a link. */
    ADDRESS: /^(?!.*:\/\/).*\d/s,
    /** The longest one worth asking for. */
    ADDRESS_LETTERS: 200,
    /** What TomTom finds has to be a street or a house, not a town, and very likely the one that was written. */
    STREETS: ['Point Address', 'Address Range', 'Street', 'Cross Street'] as readonly string[],
    LEAST_CONFIDENCE: 0.8,
    /** How TomTom says that there is no way, or not in time. */
    NO_WAY: { status: 400, message: 'TomTom finds no way to be there in time (status 400)' },
    /** How far the addresses are looked for around home, in metres. */
    AROUND_M: 150_000,
    /** How far from home the place of the report can be: beyond, one is away, and does not leave from there. */
    HOME_KM: 40,
    /** Nearer than this one is already there. */
    THERE_KM: 0.3,
    /** How long before an appointment one looks for the way, and how many of them, the nearest first. */
    AHEAD_MS: 24 * HOUR_MS,
    MOST: 5,
    /** An appointment that ends within this time from the next one is where one leaves from. */
    SAME_OUTING_MS: 2 * HOUR_MS,
    /** The time to park and reach the door. */
    SPARE_MS: 10 * 60_000,
    /** The hour to leave is said to the five minutes, always before. */
    STEP_MS: 5 * 60_000,
    /** How long an answer is good for: the last two hours the traffic is the one of the day, before it is the usual one. */
    NEAR_MS: 2 * HOUR_MS,
    NEAR_EVERY_MS: 10 * 60_000,
    FAR_EVERY_MS: HOUR_MS,
    /** How long before asking again, when TomTom does not answer. */
    RETRY_MS: 5 * 60_000,
    /** How long before the hour to leave its notice is sent, and until how long after it is still of use. */
    NOTICE_MS: 10 * 60_000,
    NOTICE_LATE_MS: 15 * 60_000,
  },
  /** How a preposition joins the article of an hour: `alle 17`, `dalle 17`, `delle 17`. */
  JOINED_PREPOSITIONS: { a: 'all', da: 'dall', di: 'dell' },
  /** The sentences about the sky (helpers/headlines.helper.ts). */
  HEADLINES: {
    /** How many days have them: today and the two after, as long as the app may show a report without a network. */
    DAYS: 3,
    /** From this hour on, what to do is about tomorrow. */
    LATE_HOUR: 20,
    /** From this hour on, the day has begun, even if the sun is not up yet: people read it to dress. */
    EARLY_HOUR: 5,
    /** Until this hour most people sleep: what falls before it is of the night, and does not wet the day. */
    UP_HOUR: 6,
    /** How long before the sunset it is time to go out for the last light. */
    LAST_LIGHT_MS: 70 * 60_000,
    /** How long before it begins the rain of an evening is worth a word: in the morning, the day comes first. */
    EVENING_NOTICE_MS: 6 * HOUR_MS,
    /** For how long it is worth saying that a rain is over. */
    OVER_MS: 3 * HOUR_MS,
    /** How far ahead what begins in the small hours is still of this night, and not of the next one. */
    THIS_NIGHT_MS: 12 * HOUR_MS,
    /** How far a night goes, from the evening, when it says whether it freezes. */
    NIGHT_MS: 14 * HOUR_MS,
    /** After midnight, how long after the sunrise it can still freeze: the coldest hour is the one of the dawn. */
    DAWN_FROST_MS: 2 * HOUR_MS,
    /** What falls or blows, from the worst for who is outside. */
    WORST_FIRST: ['storm', 'snow', 'gale', 'rain', 'wind', 'fog', 'light'],
    /** How each is called once it has begun, before until when. */
    BEGUN: {
      storm: 'Temporale',
      snow: 'Nevica',
      gale: 'Vento forte',
      rain: 'Piove',
      wind: 'Vento forte',
      fog: 'Nebbia',
      light: 'Due gocce',
    },
    /** What to do in the meantime. */
    ADVICE: {
      storm: 'Aspetta a uscire.',
      snow: 'Parti mezz’ora prima.',
      rain: 'Prendi l’ombrello.',
      fog: 'Se guidi, vai piano.',
      light: 'Basta il cappuccio.',
    },
    /** What comes while people sleep, said in the evening, for each kind of spell. */
    TONIGHT: {
      storm: 'Stanotte temporale.',
      snow: 'Stanotte nevica.',
      gale: 'Stanotte vento forte.',
      wind: 'Stanotte vento forte.',
      rain: 'Stanotte piove.',
      light: 'Stanotte due gocce.',
      fog: 'Stanotte c’è nebbia.',
    },
    /** What has just ended, for each kind of spell. */
    OVER: {
      storm: 'Temporale passato.',
      snow: 'Non nevica più.',
      rain: 'Ha smesso di piovere.',
      light: 'Ha smesso di piovere.',
      fog: 'La nebbia è passata.',
    },
    /** From the coldest: what to say on a day in the sun, under a high of that many degrees. */
    CLOTHES: [
      { under: 6, say: 'Copriti bene.' },
      { under: 14, say: 'Serve la giacca.' },
      { under: 30, say: 'Oggi si sta fuori.' },
    ],
    /** What to say from there on. */
    HOT: 'Stai all’ombra.',
    /** The high of a day nobody knows it of, in degrees: neither cold nor hot. */
    MILD: 20,
  },
  /** The gusts that are worth a word, in kilometres an hour: docs/adr/0019-a-strong-wind-is-told-by-its-gusts.md. */
  WIND: {
    /** From here on the wind is a strong one. */
    STRONG: 62,
    /** Down to here a strong wind has not dropped yet. */
    STILL: 50,
    /** From here on it changes the plans of a whole day, as a storm does. */
    SEVERE: 90,
    /** Nobody says a gust to the unit. */
    ROUNDED_TO: 10,
  },
  /** The calendars, read from their secret iCal addresses. */
  CALENDARS: {
    /** The appointments kept go from yesterday, there, to this many days ahead. */
    DAYS_AHEAD: 92,
    /**
     * The most times of a repeated appointment the api counts, from its first: one of every day reaches here after 54
     * years, so only a rule that repeats by the minute or by the second stops here.
     */
    MAX_REPEATS: 20_000,
    /**
     * How long the api reads one appointment, with all its repeats, before it gives the calendar up: while it reads, it
     * answers nobody. The one of every day for 54 years takes less than 2 seconds on a laptop, and a small server is a
     * few times slower; a rule that matches no day, such as the 30th of February, never ends.
     */
    APPOINTMENT_TIMEOUT_MS: 10_000,
    /** What an appointment without a title is called. */
    UNTITLED: 'Impegno senza titolo',
  },
  /** Today and the days after it that have a name: the ones in which the last day to cancel a stay is worth a word. */
  NEAR_DAYS: ['oggi', 'domani', 'dopodomani'],
  /** The days the report has the appointments of, today included. */
  AGENDA_DAYS: 60,
  /** What a deadline may hold: an assistant writes them. */
  DEADLINES: { TITLE_LENGTH: 200, NOTE_LENGTH: 1_000 },
  /** What a trip may hold: the assistant writes them too. */
  TRIPS: {
    NAME_LENGTH: 100,
    NOTE_LENGTH: 2_000,
    /** The longest trip, in days: in the last day of a longer one the year is wrong. */
    LONGEST_DAYS: 183,
    /** The places to sleep of a trip: how many at most, and what each may hold. */
    STAYS: { MOST: 30, NAME_LENGTH: 200, WHERE_LENGTH: 300, NOTE_LENGTH: 1_000 },
  },
  /** What a parcel may hold: the assistant writes them too, from what the shops and the couriers say. */
  PARCELS: {
    /** How far one is: ordered, given to the courier, out for delivery, or waiting where it is picked up. */
    STEPS: ['ordered', 'sent', 'out', 'ready'],
    /** What is known of one nobody has said anything of. */
    UNKNOWN: {
      step: 'ordered',
      day: null,
      from: null,
      to: null,
      where: null,
      keptUntil: null,
      courier: null,
      code: null,
      note: null,
      arrivedAt: null,
    },
    TITLE_LENGTH: 200,
    WHERE_LENGTH: 200,
    COURIER_LENGTH: 60,
    CODE_LENGTH: 60,
    NOTE_LENGTH: 500,
    /** An hour of the day, as `HH:MM`. */
    CLOCK: /^([01]\d|2[0-3]):[0-5]\d$/,
    /**
     * A web address. No text may have one: false mails of couriers live on them, and the app would lend them its trust.
     * They are often written without `https://`: with something after the name, or with one of the endings they have.
     */
    WEB_ADDRESS:
      /https?:\/\/|\bwww\.\S|\b[a-z\d-]+\.[a-z]{2,}\/\S|\b[a-z\d-]{2,}\.(?:com|net|org|info|it|eu|io|co|ly|cc|me|app|biz|shop|store|site|online|live|top|vip|icu|xyz|click|link)\b/i,
    /** For how long one that has arrived is remembered, two months: a mail read late must not bring it back. */
    REMEMBERED_MS: 60 * 24 * HOUR_MS,
  },
  /** The services at home, as a status page of Uptime Kuma shows them (https://github.com/louislam/uptime-kuma). */
  HOUSE: {
    /** The address of a status page, as a browser opens it: `https://<host>/status/<slug>`. */
    STATUS_PAGE: /^https?:\/\/[^/?#@\s]+\/status\/[\w-]+\/?$/,
    /** Whether a service answers, or is being worked on, or nobody looks at it any more. */
    STATES: ['up', 'down', 'maintenance', 'unwatched'],
    /** What each status of a beat means; one that is being tried again is not down yet. */
    BEATS: { 0: 'down', 1: 'up', 2: 'up', 3: 'maintenance' } as Readonly<Record<number, 'up' | 'down' | 'maintenance'>>,
    /** How many beats have to be missing, one after the other, before nobody looks at a service any more. */
    MISSED_BEATS: 3,
    /** For how long what it said last is worth a line in the morning notice. */
    FRESH_MS: 10 * 60_000,
  },
  /** The news: a few stories a day, from the sites the person has written on the server. */
  NEWS: {
    /** A line of the sites' file: what the site is about, and its address as the last word. */
    SITE_LINE: /^(\S.*?)\s+(https:\/\/\S+)$/,
    /** What a line begins with that says what the person does not care about, and what each word there has at least. */
    UNWANTED_MARK: '-',
    UNWANTED_WORD: /[\p{L}\p{N}]/u,
    /** The hour, there, the day of the news begins at: from then on the sites are asked for what they have. */
    FIRST_HOUR: 6,
    /** How long before asking again, when no site has answered. */
    RETRY_MS: 15 * 60_000,
    /**
     * How old a story can be: at six, the whole day before, because many sites write only its day, which is a midnight.
     * It is 30 hours, one more when the clocks go back, and one for what comes late.
     */
    FRESH_MS: 32 * HOUR_MS,
    /** How old one can be, when its topic has too little of the last day: a week. */
    RECENT_MS: 7 * 24 * HOUR_MS,
    /** How many stories of each site are kept, at most: some write one every ten minutes. */
    PER_SITE: 15,
    /**
     * How many days are kept before the last one: their stories can still be read, and are not given again. It has to be
     * more than a week, which is how old a story can be.
     */
    DAYS_KEPT: 14,
    /** How many stories there are to read, at most: they are meant to be finished. */
    MOST: 20,
    /**
     * When two titles tell the same story: how many words they share at least, how long a word has to be to count, and how
     * much of the shorter one those words are. Tried on 17 mornings of 49 sites: with less than half, two updates of
     * two programs are one story.
     */
    SAME_STORY: { WORDS: 2, WORD_LETTERS: 4, SHARE: 0.5 },
    /** For how long one that is saved no more is remembered: whoever took it off by mistake can put it back. */
    REMEMBERED_MS: 24 * HOUR_MS,
    /** What the assistant may write of each. */
    SUMMARY_LENGTH: 600,
    WHY_LENGTH: 150,
  },
  /** The feeds the news come from: RSS 2.0, RSS 1.0 (RDF) and Atom. */
  FEEDS: {
    /** What a site is asked for: its feed, or the page that says where it is. */
    ACCEPT: 'application/rss+xml, application/atom+xml, application/xml;q=0.9, text/html;q=0.8, */*;q=0.1',
    /** The longest answer the api reads, 5 MB: it asks all the sites at the same time, and has little memory. */
    MAX_BYTES: 5_000_000,
    /**
     * How many tags and entities it may have, and how long the api may take to read it: few megabytes of them, made on
     * purpose, are more than its memory, or hold it for minutes. The most crowded of 37 real ones had 35,000.
     */
    MARK: /[<&]/,
    MAX_MARKS: 200_000,
    READING_MS: 5_000,
    /** The types with which a page says that a link is of its feed. */
    TYPES: /^application\/(?:rss|atom)\+xml\b/i,
    /**
     * The names of the parts: the feed, what holds the stories in RSS 2.0, the stories, and of a story its moment and
     * what it says, the best first.
     */
    ROOTS: ['rss', 'rdf:RDF', 'feed'],
    CHANNEL: 'channel',
    ENTRIES: ['item', 'entry'],
    DATES: ['pubDate', 'dc:date', 'published', 'updated'],
    TEXTS: ['description', 'summary', 'content:encoded', 'content'],
    /** How many characters are kept of a title and of a text, how many an address may have, and how long an id is. */
    TITLE_LENGTH: 300,
    TEXT_LENGTH: 500,
    LINK_LENGTH: 2_000,
    ID_LENGTH: 12,
    /** What a site adds to an address to know where its readers come from. */
    TRACKING: /^utm_/,
    /** The tags that do not part two words, and the ones whose text is not for who reads. */
    INLINE: [
      'a',
      'abbr',
      'b',
      'bdi',
      'cite',
      'code',
      'em',
      'i',
      'mark',
      'q',
      'small',
      'span',
      'strong',
      'sub',
      'sup',
      'u',
    ],
    UNREAD: ['figure', 'iframe', 'noscript', 'script', 'style', 'svg', 'template', 'title'],
    /** The beginning of a tag that does not format a title: there it is what the title is about, `The <dialog> element`. */
    NOT_FORMATTING: /<(?!\/?(?:a|abbr|b|br|cite|code|em|i|mark|q|small|span|strong|sub|sup|u)\b[^<>]*>)/gi,
    /** The line WordPress adds under a text, in Italian and in English; it is looked for in texts up to that long. */
    SIGNATURE:
      /\s*(?:L['’]articolo .{1,300}? (?:proviene da|è tratto da|sembra essere il primo su) .{1,100}|The post .{1,300}? (?:appeared first on|first appeared on) .{1,100})$/u,
    SIGNED_LENGTH: 5_000,
    /** The link to the story some sites leave after a text; in English after a whole sentence, or «Open Source» is cut. */
    LAST_LINK: /\s+(?:Leggi|(?<=[.!?…]\s+)(?:Source|Read more))$/u,
    /** The part of an address with which a site says that a story is paid for by who it speaks of. */
    PAID: /\/(?:adv|advertorial|branded-content|native|promo|sponsored|sponsorizzato)\//i,
    /** The dots with which it says that a text goes on. */
    GOES_ON: /\s*\[(?:…|\.{3})\]/g,
  },
  /** The morning notice, which the browser's maker delivers (Web Push, RFC 8030). */
  NOTICES: {
    /**
     * The servers of the browsers' makers: Apple, Google, Mozilla and Microsoft. The api sends to no other, so nobody can
     * have it call an address of the network it is in.
     */
    HOSTS: /^(?:[\w-]+\.)*(?:push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/,
    /** After this long the notice is about a morning that is over, so it is not sent, nor delivered, any more. */
    LATE_MS: 60 * 60_000,
    /** How they travel: for as long as above, and no phone that saves its battery is woken for them. */
    DELIVERY: { lastsMs: 60 * 60_000, urgency: 'normal' },
    /** The longest text: the makers take 4096 bytes in all, or nothing, and a phone shows only a few lines of it. */
    TEXT_LENGTH: 1_000,
    ICON: '/icons/icon-192.png',
    /** What each opens, and the name it goes by on the phone: the next one with the same name takes its place. */
    MORNING: { page: '/oggi', tag: 'report' },
    DEPARTURE: { page: '/agenda', tag: 'report-departure' },
  },
  /** What the api does by itself, besides answering. */
  BACKGROUND: {
    /** How often it looks whether there is something to do. */
    EVERY_MS: 60_000,
    /** How long the weather and the calendars are good for: Open-Meteo has news every 15 minutes. */
    FRESH_MS: 10 * 60_000,
    /** How long the weather of the next trip is good for: nobody is there yet. */
    AWAY_MS: HOUR_MS,
    /** How long it waits before asking again who did not answer. */
    RETRY_MS: 3 * 60_000,
  },
  /** The time zone of the days until a place is chosen. */
  FIRST_TIME_ZONE: 'Europe/Rome',
  /**
   * What the name of a time zone looks like: `Europe/Rome`, `Etc/GMT+1`, `+01:00`. Temporal takes a date or a time for one
   * too, when it says its zone: `2027-01-05T00:00Z`, `T10+01`.
   */
  TIME_ZONE_NAME: /^(?!T\d)(?:[A-Za-z][\w+/-]*|[+-]\d{2}:?\d{2})$/,
  /** The pool of connections to Postgres. */
  DATABASE: {
    /**
     * How many rows go in with one statement, which takes 65 535 values at most: a busy calendar needs more than one.
     */
    ROWS_PER_INSERT: 1_000,
    /** At most this many open connections: one person uses the app, and Postgres reserves memory for each connection. */
    POOL_SIZE: 5,
    /** How long a query waits for a free connection, or for a new one to open, before it fails. pg's default is forever. */
    CONNECT_TIMEOUT_MS: 5_000,
    /** How long Postgres lets one statement run before cancelling it: see above. */
    STATEMENT_TIMEOUT_MS,
    /**
     * How long the api waits for Postgres to answer a query. One second more than the statement timeout, so Postgres
     * normally cancels first, with an error that says why; this one ends the wait when Postgres cannot answer at all, as
     * when its container is paused, where a query would otherwise wait forever.
     */
    QUERY_TIMEOUT_MS: STATEMENT_TIMEOUT_MS + 1_000,
  },
  /** The environments the api runs in, which `NODE_ENV` names. */
  NODE_ENVIRONMENTS: ['development', 'test', 'production'],
  /** The levels the logger knows (winston's), from the most to the least severe. */
  LOG_LEVELS: ['error', 'warn', 'info', 'http', 'verbose', 'debug', 'silly'],
  /** How far the log follows causes of causes: Drizzle wraps the driver's error, which can wrap a socket's. */
  CAUSE_DEPTH: 5,
  /** The methods an OpenAPI path holds its operations under, as the specification lists them. */
  OPENAPI_METHODS: ['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace'],
  /** Where a `$ref` of the contract finds the schema of a dto class: under the class's name. */
  OPENAPI_SCHEMAS: '#/components/schemas/',
  /**
   * The tags that group the contract's operations, one per controller, with what its routes are about.
   * routing-controllers-openapi tags each operation with its controller's name, without `Controller`: Spectral fails on
   * an operation whose tag is not here, and the contract test on a tag here that no operation uses.
   */
  OPENAPI_TAGS: [
    { name: 'Health', description: 'The api’s own state: whether it and its database are up.' },
    { name: 'Report', description: 'The report of the day, whole: what every page is drawn from.' },
    { name: 'Place', description: 'Where the person is: the places to choose from, and the choice.' },
    { name: 'Deadline', description: 'What there is to do by a day: the assistant writes it, the app ticks it off.' },
    { name: 'Parcel', description: 'What is on its way: the assistant writes it, the app says when it has arrived.' },
    { name: 'News', description: 'The stories there were to read on the days gone by.' },
    { name: 'Story', description: 'The stories the person saves among the news, to read them later or again.' },
    { name: 'Notice', description: 'The morning notice: which browsers want it, and when.' },
  ],
} as const;
