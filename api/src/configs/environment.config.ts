import { z } from 'zod';
import type { Environment } from '@models';
import { environmentSchema } from '@schemas';

/**
 * Reads the environment and checks it: a variable that is missing or wrong (a port that is not a number, an unknown log
 * level, a token's file that cannot be read) stops the start with an error that names it, instead of the first request
 * failing later. The error never shows a secret: the database's address and the token are not in it, nor are the
 * calendars', TomTom's key and the address of home.
 *
 * Golden example of a config: the only place that reads `process.env` (an ESLint rule keeps it so), converting each
 * value explicitly and returning a typed object the rest of the api receives through `deps()`. The shape of the
 * variables is in schemas/.
 *
 * @param source - the variables to read: `process.env`, unless a spec passes its own.
 * @returns the checked configuration.
 * @throws Error listing every variable that is missing or wrong.
 */
export function loadEnvironment(source: Readonly<Record<string, string | undefined>> = process.env): Environment {
  const parsed = environmentSchema.safeParse(source);
  if (!parsed.success) {
    throw new Error(`The environment is not valid, so the api does not start:\n${z.prettifyError(parsed.error)}`);
  }
  const { NODE_ENV, PORT, LOG_LEVEL, APP_VERSION, REPORT_DATABASE_URL, REPORT_CLIENT_DIR, REPORT_PUBLIC_URL } =
    parsed.data;
  const { REPORT_MENU_URL, REPORT_MENU_PAGES_URL } = parsed.data;
  return {
    nodeEnv: NODE_ENV,
    port: PORT,
    logLevel: LOG_LEVEL,
    appVersion: APP_VERSION,
    databaseUrl: REPORT_DATABASE_URL,
    clientDir: REPORT_CLIENT_DIR,
    mcpToken: parsed.data.REPORT_MCP_TOKEN_FILE,
    calendarAddresses: [...new Set(parsed.data.REPORT_CALENDARS_FILE ?? [])],
    newsSites: parsed.data.REPORT_NEWS_FILE ?? [],
    departures: parsed.data.REPORT_DEPARTURES_FILE,
    publicUrl: REPORT_PUBLIC_URL,
    // An empty one is none.
    statusPageUrl: parsed.data.REPORT_STATUS_PAGE_URL || undefined,
    menu:
      REPORT_MENU_URL === undefined
        ? undefined
        : { address: REPORT_MENU_URL, pages: REPORT_MENU_PAGES_URL ?? REPORT_MENU_URL },
  };
}
