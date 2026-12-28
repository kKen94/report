# Contributing

Something does not work, or you have an idea? [Open an issue](https://github.com/kKen94/report/issues/new/choose): there
is a form for each. English or Italian, as you like. Issues are public, so leave personal data out. For a security
problem, read [SECURITY.md](SECURITY.md) instead.

The rest of this page is for those who work on the code.

## Development

You need Node.js 26 (the exact version is in [.nvmrc](.nvmrc)), npm 11, and Docker: the development database and the
database tests run in it.

```sh
npm ci              # the exact versions of package-lock.json
npm run verify      # every check the CI runs, in the same order
npm run db:dev      # the development database
npm run dev -w api  # the api, on port 3010
npm start -w client # the app, on http://localhost:4200, which passes /api to the api
```

The api starts with the values in [api/.env.local](api/.env.local), where nothing is a secret, and `GET /api/health`
answers `{"status":"ok","version":"dev","database":"ok"}`. There are no calendars and no MCP server until you
[give it some](api/README.md#the-mcp-server).

## Commands

All of them run from the root.

| Command                           | What it does                                                                                                                              |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run verify`                  | every check, in this order: dto build, type check, lint, format check, secret scan, cycles, unused code, licences, audit, tests, build    |
| `npm run build`                   | builds dto, then the api into `api/dist` and the client into `client/dist`                                                                |
| `npm run typecheck`               | type-checks the api and the client, with their tests and their configuration                                                              |
| `npm run lint`                    | ESLint on dto, the api and the client, with the rules in [eslint.base.js](eslint.base.js), and Stylelint on the client's CSS: no warning  |
| `npm run lint:fix`                | corrects what ESLint and Stylelint can correct by themselves, then formats                                                                |
| `npm run format` / `format:check` | Prettier on every file it knows, the Tailwind classes of the templates in order too: writes, or only checks                               |
| `npm run secrets`                 | secretlint on every file, so a token or a key never reaches a commit                                                                      |
| `npm run check:circular`          | madge: no import cycle in `api/src` and `client/src`                                                                                      |
| `npm run knip`                    | Knip: no file, export or dependency that nothing uses                                                                                     |
| `npm run check:licences`          | licensee: the licences of the packages that ship, among the ones in [.licensee.json](.licensee.json)                                      |
| `npm run audit:deps`              | npm audit: no serious vulnerability known in the packages that ship; it asks the npm registry                                             |
| `npm test` / `npm run test:arch`  | the api and client tests with coverage, the database ones on Postgres in Docker / the architecture specs only                             |
| `npm run db:dev` / `db:dev:stop`  | starts / stops the development database of [compose.dev.yaml](compose.dev.yaml), keeping its data                                         |
| `npm run test:links`              | the links of every Markdown file: the files and headings they point to exist, in git                                                      |
| `npm run contract:approve`        | rewrites [api/openapi.json](api/openapi.json), the approved contract, from the routes: run it after reading the difference the tests show |

## Data that is not real

This repository is public, and report is about somebody's day. So everything in it is made up: the places, the
appointments and the calendars of the tests, the examples in the documents, the pictures. A secret goes in `api/.env`,
`mcp-token` or `calendars`, and the sites somebody reads in `news`: git ignores them all, and secretlint looks for what
slips through, before each commit and in the CI. [ADR 0009](docs/adr/0009-public-code-private-data.md) has the whole
rule.

## How it is built

| Folder    | What it is                                                                  | README                               |
| --------- | --------------------------------------------------------------------------- | ------------------------------------ |
| `dto/`    | the classes the api and the client exchange, validated with class-validator | [dto/README.md](dto/README.md)       |
| `api/`    | the HTTP api and the MCP server, on Koa and routing-controllers             | [api/README.md](api/README.md)       |
| `client/` | the web app, on Angular and Tailwind, installable on the phone              | [client/README.md](client/README.md) |

[docs/architecture.md](docs/architecture.md) says where each file goes and how a report is made, and
[docs/adr](docs/adr/README.md) has the decisions, one page each. A change that goes against one of them starts from a
new decision, not from the code.

## Commits

`npm ci` installs them, through husky. Before a commit, Prettier rewrites the staged files that are out of place, and
its changes go into the commit. Then the hook checks them: secretlint, ESLint on the TypeScript of the workspaces and on
the client's templates, and Stylelint on the client's CSS; when a Markdown file is staged, it checks the links of every
Markdown file. These checks change nothing: fix the file and stage it again. The commit message must be a conventional
commit, `type(scope): Subject` (commitlint), for example `feat(client): Add the news page`.

A pull request says what changes, why, and how you saw it work. What reaches `main` and passes the CI is installed by
the servers that follow it ([docs/server.md](docs/server.md)).

## Versions held back on purpose

- **TypeScript 6.0, not 7:** TypeScript 7, the compiler rewritten in Go, has no compiler API yet, and typescript-eslint,
  madge and Angular need one.
- **class-validator 0.14, not 0.15:** routing-controllers 0.11.3 declares `class-validator ^0.14.1` as its peer.
- **madge 8 with TypeScript 6:** madge declares TypeScript 5 as an optional peer; `overrides` in
  [package.json](package.json) gives it the project's TypeScript, which it reads without problems.
- **reflect-metadata 0.2 for routing-controllers-openapi:** it asks for `^0.1.13`, which would add a second copy of the
  library that keeps the decorators' metadata for the whole process. `overrides` in [package.json](package.json) gives
  it the api's 0.2, so one copy records and reads the metadata: `npm ls reflect-metadata` shows one version.
- **@modelcontextprotocol/server 2.5.0 for the Angular CLI too:** @angular/cli asks for exactly 2.4.0, for its own MCP
  server, which would put a second copy of the SDK next to the api's, and `@modelcontextprotocol/node` could get the
  other one. `overrides` in [package.json](package.json) gives everyone the api's 2.5.0:
  `npm ls @modelcontextprotocol/server` shows one version.

## Troubleshooting

- **`npm ci` stops with `EBADENGINE`:** the Node on your path is not 26. Run `nvm use`.
- **`npm install` stops on install scripts nobody reviewed:** npm 11 runs only the install scripts that `allowScripts`
  in [package.json](package.json) allows, and with [.npmrc](.npmrc) a dependency whose scripts nobody reviewed stops the
  install. Read them (`npm view <name> scripts` lists them), then write the choice in `allowScripts`: `false` skips
  them, `true` runs them. The ten there now are denied, and none is needed: they check or build native binaries that npm
  installs already built, print a version warning, or send install statistics.
- **`npm ls` exits with `invalid: oxc-parser@0.162.0`:** drizzle-kit asks for oxc-parser 0.157 as an optional peer, and
  Knip brings 0.162. drizzle-kit loads it only to compile `procedure()` declarations, which the schema does not use; the
  error goes away when drizzle-kit moves to a newer oxc-parser.
- **A commit is refused:** the hook names the file and the check. `npm run lint:fix` corrects what ESLint and Stylelint
  can correct by themselves; a message must start with a type such as `feat`, `fix`, `docs`, `test`, `chore`.
- **The tests print a seed:** they run in a random order; `TEST_SEED=<seed> npm test` replays an order.
- **The tests run in the Asia/Kolkata time zone:** on purpose, to catch code that uses the machine's zone;
  `TEST_TZ=Europe/Rome npm test` runs them in another one.
