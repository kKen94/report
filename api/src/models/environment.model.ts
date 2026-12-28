import type { CONSTANTS } from '@constants';
import type { DepartureSettings } from './departure.model.ts';
import type { MenuSettings } from './kitchen.model.ts';
import type { NewsSite } from './news.model.ts';

/** The api's configuration, read from the environment once, at startup. */
export interface Environment {
  /** `development` prints readable log lines; `test` and `production` print JSON. */
  nodeEnv: (typeof CONSTANTS.NODE_ENVIRONMENTS)[number];
  /** The port the HTTP server listens on. */
  port: number;
  /** The least severe level the logger writes. */
  logLevel: (typeof CONSTANTS.LOG_LEVELS)[number];
  /** The running build's version, which `GET /api/health` answers with. */
  appVersion: string;
  /** Where Postgres is, as `postgres://user:password@host:port/database`: it can hold a password, so it is never logged. */
  databaseUrl: string;
  /**
   * The folder of the client's build, which the api serves; required in production. Left out on a developer's machine,
   * where `ng serve` serves the client.
   */
  clientDir?: string;
  /**
   * The token the MCP server's callers send in `Authorization: Bearer <token>`, read from the file `REPORT_MCP_TOKEN_FILE`
   * names; required in production. Left out on a developer's machine, where `/mcp` is then off. A secret: never logged,
   * never sent back.
   */
  mcpToken?: string;
  /**
   * The secret iCal addresses of the calendars, read from the file `REPORT_CALENDARS_FILE` names; none when it is left
   * out, or empty. Whoever has one reads that calendar: they are never logged, never saved, never sent back.
   */
  calendarAddresses: string[];
  /** The sites the news come from, read from the file `REPORT_NEWS_FILE` names; none when it is left out, or empty. */
  newsSites: NewsSite[];
  /**
   * What it takes to say when to leave for the appointments, read from the file `REPORT_DEPARTURES_FILE` names; nothing
   * when it is left out, or empty.
   */
  departures?: DepartureSettings;
  /** Where the app is on the web, `https://…`: the browsers' makers get it with each notice, to know whose it is. */
  publicUrl: string;
  /** The status page of Uptime Kuma that watches the services at home, `https://<host>/status/<slug>`. */
  statusPageUrl?: string;
  /** Where menu is, which knows what there is to eat and to buy; nothing when it is left out. */
  menu?: MenuSettings;
}
