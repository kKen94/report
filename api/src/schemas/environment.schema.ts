import { z } from 'zod';
import { CONSTANTS } from '@constants';
import { readCalendarAddresses, readDepartureSettings, readMcpToken, readNewsSites } from '@helpers';

/** An address of menu, without the slash at its end; an empty one, as compose.yaml writes a variable nobody has set, is none. */
const menuAddressSchema = z
  .literal('')
  .or(z.string().regex(CONSTANTS.KITCHEN.ADDRESS, 'Must be the address of menu, without a page: https://<host>'))
  .transform(address => address.replace(/\/$/, '') || undefined)
  .optional();

/**
 * The variables the api reads. All of them are required, but for the files of the calendars, of the news sites and of the
 * departures, the status page, menu and, outside production, the client's folder and the MCP token's file: the values
 * for a developer's machine are in api/.env.local, the production ones in the image and the compose file, so a variable
 * missing in production stops the start instead of taking a value meant for somewhere else.
 */
export const environmentSchema = z
  .object({
    NODE_ENV: z.enum(CONSTANTS.NODE_ENVIRONMENTS),
    PORT: z.coerce.number().int().min(1).max(65_535),
    LOG_LEVEL: z.enum(CONSTANTS.LOG_LEVELS),
    APP_VERSION: z.string().trim().min(1),
    // Prefixed: DATABASE_URL is a name many tools read. One exported in the shell for another project would win over
    // api/.env.local, because Node lets the environment win over an env file, and the api would migrate that database.
    REPORT_DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
    // The folder of the client's build. The image sets it; on a developer's machine `ng serve` serves the client
    // instead.
    REPORT_CLIENT_DIR: z.string().trim().min(1).optional(),
    // The file that holds the token the MCP server's callers send, read here, once. A secret goes in a file,
    // never in a variable: a container's variables are shown in clear by `docker inspect` and by the tools that manage
    // containers. Outside production it may be left out, and /mcp is off.
    REPORT_MCP_TOKEN_FILE: z.string().trim().min(1).transform(readMcpToken).optional(),
    // The file with the calendars' secret addresses, one per line, read here, once, like the token's. An empty one is a
    // report without calendars.
    REPORT_CALENDARS_FILE: z.string().trim().min(1).transform(readCalendarAddresses).optional(),
    // The file with the sites the news come from, one per line, read here, once. An empty one is a report without news.
    REPORT_NEWS_FILE: z.string().trim().min(1).transform(readNewsSites).optional(),
    // The file with TomTom's key and the address one leaves from, read here, once. An empty one is a report that does not
    // say when to leave, and an api that asks TomTom nothing.
    REPORT_DEPARTURES_FILE: z.string().trim().min(1).transform(readDepartureSettings).optional(),
    // Where the app opens: the services that carry a notice to a phone ask who sends it.
    REPORT_PUBLIC_URL: z.url({ protocol: /^https$/ }),
    // The status page of Uptime Kuma that watches the services at home. Left empty, as compose.yaml writes a variable
    // nobody has set, it is a report without them.
    REPORT_STATUS_PAGE_URL: z
      .literal('')
      .or(
        z
          .string()
          .regex(CONSTANTS.HOUSE.STATUS_PAGE, 'Must be a status page of Uptime Kuma: https://<host>/status/<slug>'),
      )
      .optional(),
    // Where the api asks menu what there is to eat and to buy, and where a browser opens it when that is another
    // address. Left empty, it is a report without them.
    REPORT_MENU_URL: menuAddressSchema,
    REPORT_MENU_PAGES_URL: menuAddressSchema,
  })
  .refine(variables => variables.NODE_ENV !== 'production' || variables.REPORT_CLIENT_DIR !== undefined, {
    message: "Required in production: the folder of the client's build, which the api serves",
    path: ['REPORT_CLIENT_DIR'],
  })
  .refine(variables => variables.NODE_ENV !== 'production' || variables.REPORT_MCP_TOKEN_FILE !== undefined, {
    message: 'Required in production: the file with the token the MCP server’s callers send',
    path: ['REPORT_MCP_TOKEN_FILE'],
  });
