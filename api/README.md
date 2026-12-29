# api

The HTTP api of report, on Koa 3 and routing-controllers, and its MCP server. One Node process serves both, and it is
the only one that touches the database: Postgres 18, through Drizzle. It also works by itself: it keeps the weather, the
calendars and the services at home fresh, gathers the news, and sends the morning notice.

## Run it

From the root of the repository, with Docker running. The first command starts the development database
([compose.dev.yaml](../compose.dev.yaml)): on 127.0.0.1 only, port 55433, so it never meets another Postgres on 5432.

```bash
npm run db:dev
```

```bash
npm run dev -w api
```

The second builds the api and starts it from `dist` with the values in [.env.local](.env.local). At startup the api
applies the migrations the database does not have yet; when one fails, it stops. `npm run db:dev:stop` stops the
database and keeps its data. A value of your own, or a secret, goes in `api/.env`, which git ignores and which wins over
`.env.local`.

```bash
curl -i http://localhost:3010/api/health
```

It answers 200 with `{"status":"ok","version":"dev","database":"ok"}`, or 503 when the database does not answer.

## Environment

The api does not start, and says which variable is wrong, when one is missing or invalid
([environment.config.ts](src/configs/environment.config.ts)). The first six always have to be there, `REPORT_CLIENT_DIR`
in production, and the others only for what they switch on.

| Variable                 | Values                                                                                                                                                                                    | In `.env.local`       |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| `NODE_ENV`               | `development` (readable logs), `test`, `production` (JSON)                                                                                                                                | `development`         |
| `PORT`                   | the port to listen on, 1 to 65535                                                                                                                                                         | `3010`                |
| `LOG_LEVEL`              | `error`, `warn`, `info`, `http`, `verbose`, `debug`, `silly`                                                                                                                              | `debug`               |
| `APP_VERSION`            | the running build's version, which `GET /api/health` returns and every answer under `/api` carries                                                                                        | `dev`                 |
| `REPORT_DATABASE_URL`    | `postgres://user:password@host:port/database`; never logged                                                                                                                               | the dev database      |
| `REPORT_PUBLIC_URL`      | the `https://` address the app opens at: the services that carry the notices ask who sends them                                                                                           | `https://report.test` |
| `REPORT_CLIENT_DIR`      | the folder of the client's build, which the api serves                                                                                                                                    | not set               |
| `REPORT_MCP_TOKEN_FILE`  | the file with the MCP server's token: 32 characters or more of letters, digits and `-._~+/`, never logged; empty is no MCP server                                                         | not set               |
| `REPORT_STATUS_PAGE_URL` | the status page of Uptime Kuma that watches the services at home, `https://<host>/status/<slug>`; empty is none                                                                           | not set               |
| `REPORT_CALENDARS_FILE`  | the file with the calendars' secret addresses, `https://` or `webcal://`, one per line; `#` begins a comment                                                                              | not set               |
| `REPORT_DEPARTURES_FILE` | the file with what it takes to say when to leave: the key of TomTom and, on the next line, the address one leaves from; never logged                                                      | not set               |
| `REPORT_NEWS_FILE`       | the file with the sites of the news, one per line: what the site is about, then the `https://` address of its feed or of its page; a line that begins with `-` has the words to leave out | not set               |

Without `REPORT_CLIENT_DIR` the api serves only `/api`: on a developer's machine `ng serve` serves the client. In the
image it is the client's build, which the api reads into memory when it starts and serves from there, with the routes
first: `/api` and `/mcp` never answer with a page, a path without an extension gets `index.html` for the Angular router,
except under `/.well-known`, where clients look for a site's metadata, and a file that is not there gets a 404. The page
carries a `Content-Security-Policy`: the browser loads and runs the app's own files alone, so a text that comes from a
stranger's site stays a text, and no other site can show the app in a frame.

Without `REPORT_MCP_TOKEN_FILE`, or with nothing in that file, the api does not serve the MCP server: `/mcp` gets the
api's 404, and the report says that there is no assistant, so the app says what waits for one. The token and the
calendars' addresses are secrets, so `.env.local` has neither ([The MCP server](#the-mcp-server)).

## How the code is organised

The modules, who may import whom and the libraries each may use are in [docs/architecture.md](../docs/architecture.md);
the architecture specs in [\_\_tests\_\_/architecture](__tests__/architecture) check them on every test run. One of them
checks the links of every Markdown file in the repo. In short, a request goes down: controller → service → repository or
integration, with mappers turning models into dtos at the edge. Interfaces, types and enums live in
[models](src/models), never at the top of the file that uses them. A controller, an MCP tool, a service, a repository,
an integration or a middleware holds itself alone: a utility function goes in [helpers](src/helpers). A constant has a
file of its own, never beside a function nor inside it: a fixed value is in [constants.ts](src/constants.ts), a schema
in [schemas](src/schemas), and what several specs share in [mocks](__tests__/mocks).

Each kind of file has a golden example, the file to copy when you write a new one:

| Kind          | Golden example                                                                                                                                            |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| controller    | [health.controller.ts](src/controllers/health.controller.ts), and [place.controller.ts](src/controllers/place.controller.ts) for one that takes something |
| MCP tool      | [check-service.tool.ts](src/mcp/check-service.tool.ts)                                                                                                    |
| schema        | [deadline.schema.ts](src/schemas/deadline.schema.ts)                                                                                                      |
| service       | [health.service.ts](src/services/health.service.ts)                                                                                                       |
| repository    | [health.repository.ts](src/repositories/health.repository.ts), and [deadline.repository.ts](src/repositories/deadline.repository.ts) for one with a table |
| integration   | [open-meteo.integration.ts](src/integrations/open-meteo.integration.ts)                                                                                   |
| db            | [database.db.ts](src/db/database.db.ts)                                                                                                                   |
| mapper        | [health.mapper.ts](src/mappers/health.mapper.ts)                                                                                                          |
| model         | [http-error.model.ts](src/models/http-error.model.ts)                                                                                                     |
| middleware    | [error.middleware.ts](src/middlewares/error.middleware.ts)                                                                                                |
| helper        | [log-line.helper.ts](src/helpers/log-line.helper.ts)                                                                                                      |
| config        | [environment.config.ts](src/configs/environment.config.ts)                                                                                                |
| spec          | [app.spec.ts](__tests__/app.spec.ts), through the real Koa app on a loopback port                                                                         |
| database spec | [health.repository.spec.ts](__tests__/repositories/health.repository.spec.ts), on a real Postgres                                                         |

To add a route: a dto in `dto/src`, a controller method with what the contract says about it, a service method, a
mapper, then register the controller in [controllers/index.ts](src/controllers/index.ts) and its tag in `OPENAPI_TAGS`,
in [constants.ts](src/constants.ts), if it is new; last, approve the new contract ([The contract](#the-contract)). A
module is imported through its alias (`@services`); the files inside a module import each other with a relative path.

To change the database: change the tables in [schema.db.ts](src/db/schema.db.ts), then, in `api/`,
`npx drizzle-kit generate --name <what-changed>`, read the SQL it writes in `src/db/migrations`, and commit both. A
migration that is not generated, such as one that installs an extension, starts with `--custom`. The architecture spec
[migrations.spec.ts](__tests__/architecture/migrations.spec.ts) fails while a change to the schema has no migration.

## The routes

| Route                      | What it does                                                                                                                     |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/health`          | says that the api and its database answer, and which version runs                                                                |
| `GET /api/report`          | reads the report of the day, whole: what every page is drawn from                                                                |
| `GET /api/places?name=`    | finds the places with a name, to choose from                                                                                     |
| `PUT /api/places/current`  | writes the report for a place from now on, and answers with it                                                                   |
| `PUT /api/places/here`     | writes the report for the point a device is at from now on, and answers with it                                                  |
| `PATCH /api/deadlines/:id` | says whether a deadline is done, and answers with them all                                                                       |
| `PATCH /api/parcels/:id`   | says whether a parcel has arrived, and answers with them all                                                                     |
| `GET /api/news/:day`       | reads the stories there were to read on a day of the last two weeks                                                              |
| `GET /api/stories/saved`   | reads the stories that are saved, whole                                                                                          |
| `PATCH /api/stories/:id`   | says whether a story is saved, and answers with the ids of the ones that are                                                     |
| `GET /api/notices/key`     | reads the key a browser needs to ask for its notices, and whether there is one of when to leave                                  |
| `PUT /api/notices`         | sends a browser the notices it asks for: the morning one, at a time, and the one of when to leave; a first one leaves right away |
| `POST /api/notices/stop`   | stops them                                                                                                                       |

What each takes and answers is in [the contract](#the-contract). Every answer under `/api` carries
`Cache-Control: no-store`, so what an assistant has just written is there at the next request, and `X-Release`, the
version that answers: an open app that was built from another one starts again on it
([ADR 0008](../docs/adr/0008-the-app-starts-again-by-itself.md)).

## The report

[report.service.ts](src/services/report.service.ts) writes it from what the database already has, so it answers at once
whatever the services outside do. Asking them is the work of
[background.service.ts](src/services/background.service.ts), which looks once a minute whether there is something to do:

- **The weather and the calendars** are asked for every 10 minutes, or after 3 when somebody did not answer. The last
  good answer stays, with the moment it came: the app says how old it is.
- **When to leave** for the next appointments that have an address is asked to TomTom every hour, and every ten minutes
  in the last two hours before leaving, while the place of the report is near home
  ([ADR 0016](../docs/adr/0016-when-to-leave-by-car-from-home.md)). What it says stays in memory. Without the key nobody
  is asked.
- **The weather where the next trip goes** is asked for once an hour, however far the trip is.
- **The services at home** are asked for every minute, on a status page of Uptime Kuma
  ([ADR 0012](../docs/adr/0012-the-services-at-home-from-a-status-page.md)). What it says stays in memory.
- **The news** are gathered once a day, from six in the morning on, and again when their file is another
  ([ADR 0013](../docs/adr/0013-a-few-news-that-end.md)). When no site answers they are asked for again after 15 minutes.
  Rules pick a few of them, one topic after the other, until an assistant chooses; a topic that has nothing new has what
  is left of its week ([ADR 0023](../docs/adr/0023-the-days-gone-by-and-the-stories-to-keep.md)). A story whose address
  says that it is paid for is left out, and so is one with a word the person does not care about
  ([ADR 0022](../docs/adr/0022-more-news-and-words-to-leave-out.md)).
- **The morning notice** leaves once a day for each browser, at the time it asked for. One that cannot leave is tried
  again for an hour, and then it is too late for a morning notice.
- **The notice of when to leave** goes to the browsers that want it, ten minutes before the hour, once for each
  appointment. It is of use until a quarter of an hour after: then it is not sent any more, nor delivered.

What holds everywhere:

- **Every hour is the one of the place.** What today is, the days of the appointments, the day a deadline is for and the
  time of the notice are read in the time zone of the place chosen, `Europe/Rome` until there is one. Only
  [zoned-time.helper.ts](src/helpers/zoned-time.helper.ts) turns a moment into a day or an hour, and always with the
  name of a zone.
- **The place** is one that was chosen, or about the point a device is at
  ([place.service.ts](src/services/place.service.ts)). Such a point has a number below zero, where the places of
  GeoNames have theirs above, and only the last one stays in the database
  ([ADR 0021](../docs/adr/0021-the-place-follows-the-phone.md)).
- **The sentences** about the sky are a list, each from a moment on
  ([headlines.helper.ts](src/helpers/headlines.helper.ts)): the app shows the one of the moment it looks at, and the
  notice the one of the morning, so the two say the same. The rain, the snow and the fog come from the weather of each
  hour, and the wind from its gusts ([wind.helper.ts](src/helpers/wind.helper.ts),
  [ADR 0019](../docs/adr/0019-a-strong-wind-is-told-by-its-gusts.md)).
- **A calendar's address is a secret.** It is in its file alone: the database knows the calendar by a digest of it, and
  the log by its line in the file.
- **A notice goes only to the servers of the browsers' makers,** `NOTICES.HOSTS` in [constants.ts](src/constants.ts): a
  browser sends the address to call, and nobody can have the api call one of the network it is in. The keys that sign
  the notices are made at the first use and stay in the database: new ones would silence every browser.
- **What a service outside answers is checked** before it is used, and has a limit on how long it takes and on how long
  it is ([outside-request.helper.ts](src/helpers/outside-request.helper.ts)). When it only sends elsewhere, the api goes
  on the same machine or, over HTTPS, on another one of the web, and never on the network it is in
  ([outside-hop.helper.ts](src/helpers/outside-hop.helper.ts)). What a site writes in its feed is a stranger's: its
  texts lose their formatting, a link that opens no page of the web is left out
  ([news-feed.helper.ts](src/helpers/news-feed.helper.ts)), and there is a limit on its tags and on how long they take
  to read, because each site is read by the one thread that answers everybody. What an assistant writes of a parcel
  comes from a stranger's mail: a text with a web address in it is refused
  ([ADR 0014](../docs/adr/0014-parcels-from-the-mails.md)).

## Errors and logs

- Every error leaves with one body, `{ code, name, message, errors? }`, and never a stack trace. Throw an error from
  [models](src/models/http-error.model.ts); anything else becomes a generic 500, and the real error goes to the log,
  with the errors behind it (`cause`): Drizzle's error, and under it the driver's, which says what happened.
- A route or a method that does not exist is a 404 with the same body, and a body that is not JSON a 415: it is what
  keeps another site's page from writing.
- Every request gets an id, sent back in `X-Request-Id` and stamped on every log line written while serving it.
- Logs are JSON lines on stdout with a UTC timestamp, readable lines in development. Never log a secret or a person's
  data: the title of an appointment and the name of a calendar are.

## The contract

The contract is the OpenAPI document of every route: [openapi.ts](src/openapi.ts) builds it from the controllers'
decorators and the dto classes, and nobody writes it by hand. Each route has `@OpenAPI({ summary, description })`, where
the description says what the route does, what each field holds and how the route fails, and a `@ResponseSchema` for its
answer and for each error status it sends, with `HttpErrorDto`. The 500 that any route can answer is added by
openapi.ts.

[openapi.spec.ts](__tests__/contract/openapi.spec.ts):

- compares the document with the approved copy, [openapi.json](openapi.json), which the client's SDK is generated from.
  A change to a route or a dto fails the test and shows the difference: read it, then `npm run contract:approve`
  rewrites the copy, which goes in the same commit;
- lints it with Spectral's recommended rules for OpenAPI, which must find nothing, not even a hint; a rule that does not
  fit this api is turned off there, with its reason;
- checks that every error response has the error body, and that the body the api sends is an `HttpErrorDto`.

## The MCP server

[mcp.middleware.ts](src/middlewares/mcp.middleware.ts) serves the MCP server on `/mcp`, before the routes, with the
official SDK, when there is a token: it is the way in of an assistant, any program with an AI that speaks MCP. It speaks
the 2026-07-28 protocol and the 2025 one, which some connections of Claude still open with, both without sessions: each
request gets a server of its own. Before the SDK reads anything:

- a request with an `Origin` header gets 403: it comes from a web page, and an assistant is not one;
- a request without the token in `Authorization: Bearer <token>` gets 401, with `WWW-Authenticate: Bearer`. The token is
  compared in constant time, and it never reaches the SDK or the log;
- a body over 1 MiB gets 413, before it is read.

Every answer of `/mcp` carries `Cache-Control: no-store`, so no cache keeps it; the ones the SDK writes carry
`no-transform` too, so no proxy holds back a stream of events to compress it.

`/mcp` is not in the contract: what it takes and returns are the tools' own schemas, which a client reads with
`tools/list`.

| Tool              | What it does                                                            |
| ----------------- | ----------------------------------------------------------------------- |
| `check_service`   | says that the api and its database answer, and which version runs       |
| `list_deadlines`  | lists what there is to do, and what was done today                      |
| `add_deadline`    | adds something to do by a day; the same one twice is added once         |
| `change_deadline` | changes the fields given of a deadline                                  |
| `remove_deadline` | takes out one written by mistake; what is done is ticked off instead    |
| `list_trips`      | lists the trips that are not over, with where to sleep                  |
| `find_places`     | finds a town by its name, for the trip that goes there                  |
| `add_trip`        | writes a trip; the same one twice is there once, with the stays of both |
| `change_trip`     | changes the fields given of a trip; the stays are given all together    |
| `remove_trip`     | takes out one written by mistake, or one that will not be               |
| `list_news`       | lists the stories the sites had this morning, and which are chosen      |
| `choose_news`     | chooses the ones to read, with a summary and a reason for each          |
| `list_parcels`    | lists what is on its way, and what has arrived in the last two months   |
| `save_parcel`     | writes a parcel or its last news; the same one twice is written once    |

A tool is a class in [mcp](src/mcp), and [check-service.tool.ts](src/mcp/check-service.tool.ts) is the one to copy: a
name in snake_case, a `title`, a description that says what the tool does, what it returns and what it does not do,
strict Zod schemas for what it takes and what it returns, the four hints, and `run()`, which calls the services. The
tool goes in `MCP_TOOLS`, in [mcp/index.ts](src/mcp/index.ts). Whatever it throws reaches the assistant as a tool error
with a hint for what to do next and the message an HttpError carries, which is written for the caller; an unexpected
error reaches it as its status text alone, and its message goes to the log
([mcp-tool.helper.ts](src/helpers/mcp-tool.helper.ts)).

To try it on this machine, write a token in `mcp-token`, at the root of the repo, which git ignores:
`openssl rand -hex 32 > mcp-token`. Then `REPORT_MCP_TOKEN_FILE=../mcp-token` in `api/.env`, `npm run dev -w api`, and,
with Claude Code for example, from the root of the repo,
`claude mcp add --transport http report-dev http://localhost:3010/mcp --header "Authorization: Bearer $(cat mcp-token)"`,
which keeps the token out of the shell's history. The calendars, the news and when to leave go in the same way: what
they need in `calendars`, in `news` and in `departures`, at the root, which git ignores too, with
`REPORT_CALENDARS_FILE=../calendars`, `REPORT_NEWS_FILE=../news` and `REPORT_DEPARTURES_FILE=../departures`.

## Tests

```bash
npm test
```

From the root, or `npm test -w api`, with Docker running. The specs live in [\_\_tests\_\_](__tests__), mirroring `src`,
in two Vitest projects:

- `unit`: everything that queries no database. It needs no Docker, so `npm run test:arch` and the link check of the
  pre-commit hook run without it; its database points nowhere, and a query fails at once.
- `database`: the specs in `db/` and `repositories/`, and those of the copies of the database, on a real Postgres.
  Testcontainers starts it once per run, from the image in [compose.dev.yaml](../compose.dev.yaml), and applies the
  migrations to a template; each spec copies the template into a database of its own
  ([test-database.ts](__tests__/support/test-database.ts)).

The server's own scripts ([scripts](../scripts)) are tested in `scripts/`, by running them:
[update.spec.ts](__tests__/scripts/update.spec.ts) with stand-ins for docker and curl, one case for each way an update
can end, and [backup.db.spec.ts](__tests__/scripts/backup.db.spec.ts) in Postgres's own container, where a copy is
restored and compared, and a hundred days go by.

The suite:

- refuses any connection to a host other than this machine ([network-guard.ts](__tests__/setup/network-guard.ts)): the
  weather, the calendars and the notices of the specs are made up;
- runs in a random order, printing the seed to replay it (`TEST_SEED`);
- runs in the Asia/Kolkata time zone with the en-US locale, or the zone in `TEST_TZ`;
- fails when coverage drops below the thresholds in [vitest.config.ts](vitest.config.ts).

## Troubleshooting

- **The api exits with "The environment is not valid":** the lines after it name each variable and what is wrong.
- **The api exits with "The api did not start" and `ECONNREFUSED` in the cause:** the database is not running;
  `npm run db:dev`.
- **The log says "The weather was not refreshed", or "Calendar 2 was not refreshed":** the reason is on the same line,
  such as `ENOTFOUND` or `status 404`; the number is the calendar's place among the addresses in the file. The last good
  answer stays, and the api tries again after 3 minutes. A calendar that answers 404 has a new secret address.
- **The log says "A site was not read for the news":** the reason is on the same line. A site that "has no feed the api
  can read" answered with a page that does not name its feed: write the address of the feed itself. One that "sends the
  api to an address it may not call" has moved to an `http://` address, or to one of a network at home: write where the
  feed is now.
- **The log says "The services at home were not read":** it says each reason once, and tries again every minute. With
  `status 404` or `status 500` the status page of `REPORT_STATUS_PAGE_URL` does not exist, or is not published.
- **The log says "Not serving the MCP server":** there is no token, which is right without an assistant. With one, write
  it in the file of `REPORT_MCP_TOKEN_FILE`.
- **The tests fail with "The database specs start Postgres with Docker":** Docker is not running; start it.
- **`migrations.spec.ts` fails, "nothing is left to generate":** a change to the schema has no migration yet; generate
  it as in [How the code is organised](#how-the-code-is-organised).
- **`deps()` throws "No dependencies bound":** an entry point did not call `initDeps()`; a spec gets them from
  [vitest.setup.ts](vitest.setup.ts).
- **A test fails with "Blocked by the api unit-test network guard":** the test reached for a remote host; the message
  says which line, and how to stub it.
- **`dto` cannot be found, or its types are old:** `npm run build -w dto`; `npm test` and `npm run typecheck` rebuild it
  when it changed.
