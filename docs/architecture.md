# Architecture: modules, dependencies and folders

## Overview

```mermaid
flowchart LR
  browser["Browser or installed app"] -->|"through the login"| proxy
  assistant["An assistant, if there is one"] -->|"token in the header"| proxy
  subgraph server["Server"]
    proxy["Reverse proxy with the login"]
    subgraph app["App service: one Node process"]
      pages["Angular pages"]
      http["HTTP API: controllers"]
      mcp["MCP server: tools"]
      back["Background: a look every minute"]
      svc["Services: data rules"]
      repo["Repositories: Drizzle"]
      integ["Integrations"]
    end
    db[("Postgres")]
    backup["Backup: pg_dump every night"]
    update["Scheduler: scripts/update.sh"]
  end
  proxy --> pages
  proxy -->|"/api"| http
  proxy -->|"/mcp, without the login"| mcp
  http --> svc
  mcp --> svc
  back --> svc
  svc --> repo --> db
  svc --> integ
  integ -->|"forecast, places"| meteo["Open-Meteo"]
  integ -->|"what a place is called"| photon["Photon"]
  integ -->|"what the stations measure"| hub["Meteo-Hub"]
  integ -->|"iCal files, read only"| calendars["Calendars"]
  integ -->|"addresses and hours, to say when to leave"| tomtom["TomTom"]
  integ -->|"a status page, read only"| kuma["Uptime Kuma"]
  integ -->|"feeds, once a day"| news["The sites one reads"]
  integ -->|"notices"| push["Browsers' makers: Apple, Google, Mozilla, Microsoft"]
  backup --> db
  update -->|"the newest commit and its image"| github["GitHub: main and the registry"]
  update -->|"a copy first, then the new release"| app
```

## The api modules

Every module has its own folder in `api/src`, or a file at its root, and an architecture spec
(`api/__tests__/architecture/modules.spec.ts`) checks who can import whom. A module the table does not list cannot
exist.

| Module       | Folder or file  | What it does                                                                                                                                                                                | Can import                                                   |
| ------------ | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| app          | `app.ts`        | builds the Koa app: the middlewares, the MCP server, the routes and the client's files                                                                                                      | routing, MCP tools, middlewares, models, constants           |
| server       | `server.ts`     | startup: environment, logger, the client's files, database and migrations, listening, the work in the background, shutdown                                                                  | app, configs, db, deps, services, helpers, constants         |
| contract     | `openapi.ts`    | the OpenAPI document of the routes, from their decorators and the dto classes                                                                                                               | routing, helpers, models, constants                          |
| routing      | `routing.ts`    | how the routes are served, the same for the app and for the contract: the prefix, the validation of what comes in                                                                           | controllers, constants                                       |
| controller   | `controllers/`  | the HTTP routes and the shape of the incoming data                                                                                                                                          | services, mappers, constants                                 |
| MCP tools    | `mcp/`          | the tools for an assistant, one class each with its Zod schemas                                                                                                                             | services, schemas, mappers, models, constants                |
| schema       | `schemas/`      | the Zod schemas: a deadline, a trip, a parcel and a story, which several MCP tools share, the answers of Open-Meteo, of Photon, of Meteo-Hub, of TomTom and of Uptime Kuma, the environment | helpers, constants                                           |
| middleware   | `middlewares/`  | errors, request id and access log, the release in every answer, JSON bodies alone, the client's files, the MCP server behind its token and `Origin`                                         | helpers, configs, models, constants                          |
| service      | `services/`     | the data rules, and what the api does by itself                                                                                                                                             | repositories, integrations, helpers, models, constants, deps |
| repository   | `repositories/` | the queries: with `db/`, the only place with Drizzle                                                                                                                                        | db, models, constants, deps                                  |
| integrations | `integrations/` | the services outside: Open-Meteo, Photon, Meteo-Hub, the calendars' files, TomTom, Uptime Kuma, the feeds of the news, the notices to the browsers                                          | schemas, helpers, models, constants, deps                    |
| mapper       | `mappers/`      | from a model to a `dto`, and back                                                                                                                                                           | models, constants                                            |
| helper       | `helpers/`      | small shared pieces: the logger, days and hours in a zone, the words of a sky, the sentences of a day, the reading of a calendar and of a feed, the choice of the news                      | models, constants                                            |
| model        | `models/`       | every interface, type and enum, and the HTTP errors                                                                                                                                         | types alone (`import type`): constants, db, any library      |
| config       | `configs/`      | the environment, read and checked at startup                                                                                                                                                | schemas, models, constants                                   |
| dependencies | `deps.ts`       | what comes from outside, bound once by each entry point                                                                                                                                     | models                                                       |
| constants    | `constants.ts`  | every fixed value, even one a single file reads                                                                                                                                             | nothing                                                      |
| database     | `db/`           | the tables, the generated migrations, the connection pool                                                                                                                                   | models, constants                                            |

Some libraries belong to a few modules only, so replacing one touches those modules and nothing else:

| Library                         | Only in                                                  |
| ------------------------------- | -------------------------------------------------------- |
| Koa and routing-controllers     | controllers, middlewares, routing, app, server, contract |
| routing-controllers-openapi     | controllers, contract                                    |
| class-validator-jsonschema      | contract                                                 |
| the MCP SDK                     | MCP tools, middlewares, app                              |
| Drizzle and the Postgres driver | repositories, db, deps, server                           |
| `dto`                           | controllers, MCP tools, mappers, contract                |
| Zod                             | schemas, MCP tools, configs                              |
| ical.js, which reads calendars  | helpers                                                  |
| htmlparser2, which reads feeds  | helpers                                                  |
| web-push, which sends notices   | integrations                                             |
| winston                         | helpers                                                  |

The rules; all but the first three are checked, by the architecture specs, ESLint and madge:

- the services know neither Koa nor the MCP SDK, so they can be tested without HTTP;
- only the integrations ask something of a service outside, the ones on HTTP through `askOutside`, which limits how long
  an answer takes and how long it is;
- only the zoned-time helper turns a moment into a day or an hour, and it always takes the zone;
- controllers and MCP tools call the services, never the repositories;
- a module is imported through its alias (`@services`), which points at its barrel (`index.ts`); the files inside a
  module import each other directly, and a barrel only re-exports;
- every file in a folder carries the folder's suffix (`*.service.ts`);
- interfaces, types and enums are declared only in `models/`, in files of their own grouped by subject, never at the top
  of the file that uses them; classes only in models, controllers, MCP tools, services, repositories and integrations
  (`declarations.spec.ts`);
- a constant has a file of its own, whatever it is: a number, a table, a schema, a formatter, an instance. It never
  stands beside a function or a class, nor inside one. A fixed value of the app is in `constants.ts`, a schema in
  `schemas/`; what several tests share is in `mocks/`. It holds for the whole repo, the client, the tests and the tools
  included (`constants.spec.ts`);
- a controller, an MCP tool, a service, a repository, an integration or a middleware holds itself alone at the top of
  its file, with the one instance the api uses: a utility function goes in `helpers/`, a type in `models/`. Elsewhere
  too, a function a file keeps for itself lives only in `helpers/`; `server.ts` keeps the one that runs the start
  (`top-level.spec.ts`);
- a model imports types alone, with `import type`, so it loads nothing at run time;
- `dto` imports only its own files, class-validator, and class-transformer for the class of a list's items;
- there are no cycles between the modules (madge, which leaves out the imports of types alone: the build erases them).

## The client modules

Every module has its own folder in `client/src/app`, or a file at its root, and an architecture spec
(`client/src/__tests__/architecture/modules.spec.ts`) checks who can import whom. A module the table does not list
cannot exist.

| Module       | Folder or file      | What it does                                                                                                                                                                                                                                                          | Can import                                                                              |
| ------------ | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| app          | `app.*.ts`          | the shell around every page, the providers and the routes                                                                                                                                                                                                             | pages (with `import()` only), pieces, facades, interceptors, helpers, models, constants |
| pages        | `components/views/` | Oggi, Agenda, Notizie and Soldi, and the pages that open from Oggi: Viaggi, Casa and Salute                                                                                                                                                                           | pieces, facades, helpers, models, constants                                             |
| pieces       | `components/utils/` | the reused pieces: the top of a page and the tile that opens it, their drawings, the sky, the day line, a row of days, the icons, the bar of the sections, the settings and what is in them, what a page on hold says, what to say when something does not load       | facades, helpers, models, constants                                                     |
| facades      | `services/`         | the report, the notices, the stories that are not in the report, where the report is, the stories read, the theme, the colours of the page, the minute it is, the release of the app that runs; the first three on top of the SDK, and what the pages read in signals | SDK, helpers, models, constants                                                         |
| SDK          | `api/generated/`    | generated by orval from the approved contract, [api/openapi.json](../api/openapi.json); ignored by git                                                                                                                                                                | nothing                                                                                 |
| interceptors | `interceptors/`     | every failed request becomes an `ApiError`, the login's 401 included; the release the api answers with is kept                                                                                                                                                        | helpers, models, constants                                                              |
| helper       | `helpers/`          | the clock, days and hours in the zone of the place, what each page writes and draws from the report, the sun of a place and the moon, what the browser keeps, why something did not load, the release the page was built from                                         | models, constants                                                                       |
| model        | `models/`           | every interface, type and enum, and the `ApiError` class                                                                                                                                                                                                              | types alone (`import type`): constants, `dto`, any library                              |
| constants    | `constants/`        | every fixed value, in three files: the app's (the sections, the hues, the words and the drawings of each weather, the storage keys, the locale), the icons, and what the pages on hold say                                                                            | types alone: models                                                                     |

The styles are not a module: [styles.css](../client/src/styles.css) holds the Tailwind theme, the palette every page
makes of its hue, in light and dark, and the font.

Some libraries belong to a few modules only, so a page never reaches the network or the browser's machinery itself:

| Library                                        | Only in              |
| ---------------------------------------------- | -------------------- |
| Angular's HTTP client (`@angular/common/http`) | interceptors, app    |
| the service worker (`@angular/service-worker`) | app, facades         |
| `dto`, with `import type` only                 | models, interceptors |

The rules; all but the last are checked, by the architecture specs, ESLint and madge:

- pages and pieces read the facades, never the SDK: only a facade calls it, and it gives the pages signals;
- a page is loaded when it first opens (`loadComponent` in `app.routes.ts`): nothing imports a page statically, and the
  pages have no barrel;
- a component lives in a folder of its own, `name/name.component.ts` with its template `name.component.html`; the files
  of the other modules carry the folder's suffix (`*.service.ts`, `*.helper.ts`, `*.interceptor.ts`, `*.constants.ts`,
  and `*.model.ts`, `*.type.ts` or `*.enum.ts` in models);
- interfaces, types and enums are declared only in `models/`, in files of their own, never at the top of a component or
  a facade; classes only in models, pages, pieces, facades and the shell (`declarations.spec.ts`);
- a constant has a file of its own, as in the api, whose `constants.spec.ts` checks the client too: a fixed value is in
  `constants/`, a formatter or a token in a helper's file that holds no function;
- a component, a facade or an interceptor holds itself alone at the top of its file: a utility function goes in
  `helpers/`, a type in `models/`. Elsewhere too, a function a file keeps for itself lives only in `helpers/`
  (`top-level.spec.ts`);
- the client takes the types of `dto` alone: its classes carry class-validator's decorators, which would end up in the
  app's bundle;
- a module is imported through its alias (`@services`), which points at its barrel; the files inside a module import
  each other directly, and a barrel only re-exports;
- only `CLOCK` reads the time, so a spec can set it; there are no cycles between the modules;
- only the wall-clock helper turns a moment into a day and an hour, in the zone of the place.

## The folders

```text
report/
├── api/
│   ├── src/
│   │   ├── controllers/  mcp/  schemas/  services/  repositories/  integrations/
│   │   ├── middlewares/  mappers/  models/  helpers/  configs/
│   │   ├── db/               schema, pool, migrations (the build copies them into dist)
│   │   ├── app.ts            Koa: pages, /api and /mcp
│   │   ├── routing.ts        how the routes are served, for the app and for the contract
│   │   ├── deps.ts           what each entry point binds: the environment and the database
│   │   ├── constants.ts      every fixed value
│   │   └── server.ts         startup, migrations, the work in the background, graceful shutdown
│   └── __tests__/            unit, architecture and the server's scripts; what needs one, on a real Postgres
│       ├── mocks/            the data the tests share, all of it made up
│       └── support/          the functions they share
├── client/
│   ├── src/app/              components/views and utils, services, interceptors, helpers, models, constants, api/generated
│   ├── src/__tests__/        the specs, mirroring app/, the architecture specs, mocks/ and support/ as in the api
│   └── public/               the icons, the manifest, the service worker, the script that sets the theme, the licences
├── dto/src/                  data classes, constants
├── docs/                     the idea and its criteria, the architecture, the decisions, how to run it on a server
├── scripts/                  the server's backup, restore and update; the smoke test
├── compose.yaml              app, db, backup
├── compose.dev.yaml          the database for development, whose image the tests run too
├── Dockerfile
└── .github/workflows/        CI and image
```

## How a report is made

1. Every minute the background service looks whether something is due, and asks the status page how the services at home
   are. Every 10 minutes it asks Open-Meteo for the weather of the place, the weather stations around it for how far off
   it is, and each calendar for its file; every hour, Open-Meteo for the weather where the next trip goes. When there is
   an appointment to go to, it asks TomTom when to leave, more often as the hour comes near.
2. The integrations check what comes back; the repositories keep it, with the moment it came. What does not come leaves
   the answer before it where it is. How the services at home are, and when to leave, stay in memory: who says them is
   asked again a minute later, or within the hour.
3. The app asks for `GET /api/report`. The report service reads what is kept, for the days of the place, and writes the
   sentences of the sky, each with the moment it begins at. It asks nobody outside, so it answers at once.
4. The report service of the client keeps the answer in the browser, and the page is drawn from it at the minute it is:
   as the day goes on, the sentence, the sky and what comes next change without a new request.
5. A tick on a deadline or on a parcel shows at once, and goes to the api before the next request. A deadline, a trip or
   a parcel an assistant writes on `/mcp` is there at the next report. The report says whether there is an assistant:
   without one, what only it can write is on hold, and says so.
6. A place is chosen by its name, or it is where a phone is: the app says it when it opens and once in a while, and when
   it is another one the api asks what time it is there, what it is called and which weather it has.
7. In the morning, at the time a browser asked for, the background service writes the same report, and its sentence
   leaves as a notice.
