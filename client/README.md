# client

The web app of report: Oggi, Agenda, Notizie, Casa and Viaggi, and the two pages that wait, Soldi and Salute, on
zoneless Angular 22 with Tailwind 4, installable on the phone as a PWA. It reaches the api only through the SDK that
orval generates from the approved contract, [api/openapi.json](../api/openapi.json). The pages are in Italian; the code,
like the rest of the repo, is in English.

## Run it

From the root of the repository, with the api running ([api/README.md](../api/README.md#run-it)):

```bash
npm start -w client
```

It builds dto, generates the SDK and serves the app on http://localhost:4200, passing `/api` to the api on port 3010
([proxy.conf.json](proxy.conf.json)). When the api does not answer, the page says so, and tries again every minute or at
a press.

`ng serve` has no service worker, so there the app neither installs, nor opens without a network, nor gets a notice. To
try those, `npm run build`, then `REPORT_CLIENT_DIR=../client/dist/browser` in `api/.env` and `npm run dev -w api`: the
api serves the app on http://localhost:3010. It reads the files when it starts, so it starts again after every build.

## The SDK

`npm run generate:api -w client` writes it into `src/app/api/generated`, which git ignores: start, build, type check,
lint and test generate it first. orval writes one Angular service per tag of the contract
([orval.config.ts](orval.config.ts)); then [finalize-api.mjs](scripts/finalize-api.mjs):

- renames each `<Tag>Service` to `<Tag>Controller`: it is the api's controller seen from the client, and the name leaves
  `*Service` to the client's facades;
- turns a generated model that `dto` already defines into a re-export of the `dto` type, so a type the api and the
  client share has one definition;
- writes the barrel the `@api` alias points at.

## How the code is organised

The modules, who may import whom and the libraries each may use are in
[docs/architecture.md](../docs/architecture.md#the-client-modules); the architecture specs in
[src/\_\_tests\_\_/architecture](src/__tests__/architecture) check them on every test run. In short: a page reads a
facade (`services/`), the facade calls the SDK and gives the page signals, and every failed request becomes an
`ApiError`. Interfaces, types and enums live in [models](src/app/models), each in a file of its own (`*.model.ts`,
`*.type.ts`, `*.enum.ts`), never at the top of a component or a facade. A component, a facade or an interceptor holds
itself alone: a utility function goes in [helpers](src/app/helpers). A constant has a file of its own, never beside a
function nor inside it: a fixed value is in [constants](src/app/constants), and what several specs share in
[mocks](src/__tests__/mocks).

Each kind of file has a golden example, the file to copy when you write a new one:

| Kind        | Golden example                                                                                                                                   |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| page        | [agenda.component.ts](src/app/components/views/agenda/agenda.component.ts), with its template next to it                                         |
| piece       | [theme-switch.component.ts](src/app/components/utils/theme-switch/theme-switch.component.ts)                                                     |
| facade      | [report.service.ts](src/app/services/report.service.ts), which calls the SDK                                                                     |
| interceptor | [error.interceptor.ts](src/app/interceptors/error.interceptor.ts)                                                                                |
| helper      | [days.helper.ts](src/app/helpers/days.helper.ts)                                                                                                 |
| model       | [nav-link.model.ts](src/app/models/nav-link.model.ts), [theme-mode.type.ts](src/app/models/theme-mode.type.ts)                                   |
| spec        | [today.component.spec.ts](src/__tests__/components/today.component.spec.ts), a page with a fixed clock and the api's answers written in the spec |

To add a page: a folder in `components/views/` with the component and its template, a route in
[app.routes.ts](src/app/app.routes.ts) that loads it with `loadComponent` and gives it a title, and its link in
[app.constants.ts](src/app/constants/app.constants.ts): in `NAV_LINKS` for one of the four sections of the bar, in
`SIDE_LINKS` for one a tile of Oggi opens, which gets an arrow back. What it writes is made by a helper of its own, from
the report and the time, which come as parameters: so a spec tries any hour of any day.

## The data on the pages

- **One request brings the whole report,** and every page is drawn from it
  ([report.service.ts](src/app/services/report.service.ts)). The app asks for it again every minute while it is in view,
  and as soon as it comes back.
- **The browser keeps the last report,** so the app opens with it at once, without a network too. Beside the weather
  there is how old it is, and a calendar that has not answered for a while is named.
- **A tick shows at once,** and goes out before the next request. The ones the api does not know yet are kept in the
  browser, so none is lost. Requests leave one at a time: the last answer to arrive has to be the last one asked.
- **Which stories have been read** is known to this browser alone
  ([reading.service.ts](src/app/services/reading.service.ts)): a story is read once it is open, and the page says how
  many are left.
- **The stories of another day, and the saved ones,** are not in the report
  ([story.service.ts](src/app/services/story.service.ts)): they are asked for when somebody opens them. Which ones are
  saved is in it, and saving one is a tick like the others.
- **When something does not load,** [load-problem](src/app/components/utils/load-problem/load-problem.component.ts) says
  why and gives the way out: try again, or log in again when the login has expired, for which it answers 401. When an
  older report is on the page it stays, with one line over it.
- **Every hour is the one of the place,** never the phone's: only
  [wall-clock.helper.ts](src/app/helpers/wall-clock.helper.ts) reads a moment as a day and an hour, and it takes the
  zone. The time comes from `CLOCK`.
- **The place** ([place.service.ts](src/app/services/place.service.ts)) is one that was chosen, or it is where this
  device is. Then the app asks the browser for it when it opens and every ten minutes while it is in view. Who says no
  is not asked again, and a place chosen by its name turns it off
  ([ADR 0021](../docs/adr/0021-the-place-follows-the-phone.md)).
- **The notices** ([notice.service.ts](src/app/services/notice.service.ts)), the morning one and the one of when to
  leave, are asked for with a tap each, as browsers want; on the iPhone they need the app on the Home Screen. The
  service worker shows them and opens the app from them. The second is there only when the api knows when to leave.

## Colours, drawings and theme

- **A page has one hue,** and [styles.css](src/styles.css) makes every colour of it: how light each is and how much
  colour it has are the same for all, so the pages differ and still go together. The hue of Oggi follows the sky. A
  yellow page, Notizie, is lighter and fuller than the others (`isBright`), or it would look like clay.
  [tint.service.ts](src/app/services/tint.service.ts) sets it on the page and on the bar of the phone over the app.
- **The sky** ([sky.component.ts](src/app/components/utils/sky/sky.component.ts)) draws the weather of the moment shown,
  in day, twilight and night. A clear one has no clouds, heavy rain and storms have no sun, and the moon has its true
  phase ([moon.helper.ts](src/app/helpers/moon.helper.ts)).
- **A tile opens into its page,** and the page closes back into it: the two share a name (`opening` in
  [app.constants.ts](src/app/constants/app.constants.ts)), and the browser moves one into the other.
- **The light of a trip** is computed ([sun.helper.ts](src/app/helpers/sun.helper.ts)), so there is one for every day
  and every place, also without a network ([ADR 0011](../docs/adr/0011-trips-are-written-from-a-chat.md)).
- **Motion** stops for whoever asks the system for less of it.
- **The theme** (Auto, Chiaro, Scuro) is in the settings. The browser keeps the choice, and [theme.js](public/theme.js)
  sets it again before the first paint, so a page never flashes the other theme.

## Installation

- The production build adds Angular's service worker ([ngsw-config.json](ngsw-config.json)). It caches the app and never
  the data, and every page opens from that copy, at once, whatever the signal is
  ([ADR 0010](../docs/adr/0010-every-page-opens-from-the-phone.md)). The script the app registers is ours,
  [service-worker.js](public/service-worker.js): it starts Angular's and puts a net under it, so the answer of a proxy
  with no app behind, or a release that comes down in part, never takes the app away from the phone.
- An expired login is seen from the first request, with a 401. «Entra di nuovo» then asks the server for the same page
  (`?ngsw-bypass`, which the service worker leaves alone), and the login answers in its place.
- A phone keeps an installed app in memory, and gives it back without loading anything. So the page carries the release
  it was built from (`<meta name="release">` in [index.html](src/index.html), which the [Dockerfile](../Dockerfile)
  writes), and every answer of the api says its own in `X-Release`. When the two differ, the app downloads the other one
  and, once it is all there, starts again on it by itself, on the same page and at the same height, but never under a
  finger, with a window or a story open, or with a field half written
  ([release.service.ts](src/app/services/release.service.ts), and
  [ADR 0008](../docs/adr/0008-the-app-starts-again-by-itself.md) for the reasons). On a developer's machine both say
  `dev`, so nothing happens.
- The manifest and the icons are in [public](public). An iPhone takes the icon when the app is added to the Home Screen,
  and keeps it: to change it there, remove the app and add it again.
- The licences of the font, of the icons and of Tailwind CSS, whose rules are most of the stylesheet, are in
  [public/licences](public/licences): the app has to carry them. The Dockerfile adds the ones of the packages the app is
  made of.
- The build warns when the first download, what a phone waits for the first time, goes over the 450 kB in
  [angular.json](angular.json), and says how big it is every time. `npx ng build --stats-json` writes what fills it in
  `dist/browser-stats.json`.

## Tests

```bash
npm test -w client
```

From the root, or `npm test` for every workspace. The specs live in [src/\_\_tests\_\_](src/__tests__), mirroring
`src/app`, in two Vitest projects:

- `app`: the components, facades, interceptors and helpers, in a simulated browser (jsdom) with Angular's TestBed.
  [component-templates.spec.ts](src/__tests__/components/component-templates.spec.ts) renders every component's
  template, and an unknown element or property fails it.
- `architecture`: the rules on the source files, in Node; `npm run test:arch -w client` runs them alone.

The suite runs in a random order, printing the seed to replay it (`TEST_SEED`), in the Asia/Kolkata time zone with the
en-US locale (or the zone in `TEST_TZ`), so an hour read in the device's zone, or a text written without the Italian
locale, fails. It fails when coverage drops below the thresholds in [vitest.config.ts](vitest.config.ts).

## Troubleshooting

- **`Cannot find module '@api'`, or the SDK does not match the contract:** `npm run generate:api -w client`.
- **`dto` cannot be found, or its types are old:** `npm run build -w dto`; start, build and type check rebuild it.
- **The page says «Qualcosa non ha funzionato»:** the api is not running on port 3010, or its database is down;
  `curl -i http://localhost:3010/api/health` says which.
- **A release broke the installed app, and the phones keep the broken version:** serve `safety-worker.js`, which the
  build writes, as `service-worker.js`. The browser fetches it at the next page load, and a few seconds later it
  unregisters the service worker and deletes its caches.
