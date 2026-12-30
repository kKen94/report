<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/hero-dark.png" />
    <img src="docs/images/hero-light.png" alt="report on two phones. Oggi says “Go out before 2 pm, then it rains”, over a line that goes from sunrise to sunset with the appointments and the rain on it. Agenda says “A free hour, then a video call”, over the days of the week" width="100%" />
  </picture>
</p>

<h3 align="center">Your day in one sentence, and drawn as a line.</h3>

<p align="center">Free and open source · it runs on a server of your own · the app speaks Italian</p>

**It is young.** Oggi (today), Meteo (weather), Agenda, Notizie (news) and Casa (home) work by themselves, Viaggi
(trips) works with an assistant that writes them, and the others come one at a time: [where it stands](#where-it-stands)
says how far it is. What you see in the pictures is made up.

## How it works

1. **Say where you are,** or let the phone say it. The weather, the sunrise and every hour in the app are the ones of
   that place, on a trip too.
2. **Give it your calendars.** It reads them, and never writes in them. With a free key of
   [TomTom](https://developer.tomtom.com/) it also says when to leave for an appointment, by car and with the traffic.
3. **Write down the sites you read,** and the words of what you do not care about. Every morning there are twenty
   stories at most, of different topics. The ones you want to keep are a tap away, and so are the ones of the last two
   weeks.
4. **Read the sentence in the morning.** It comes as a notice, at the time you choose.
5. **Give it an assistant, if you have one:** any program with an AI that speaks [MCP](https://modelcontextprotocol.io),
   one that runs at home too. Tell it what is due, such as “renew the identity card by 8 January”, and it becomes a
   deadline in the app, to tick off when it is done. Tell it where you are going, and it becomes a trip: the light
   there, where you sleep, the last day to cancel. Without one, what it would write says what it waits for, and the rest
   works the same.

## What makes it different

- **A sentence, not a dashboard.** «Esci prima delle 14, poi piove»: go out before 2 pm, then it rains. It changes as
  the day goes on, and in the evening it speaks of tomorrow. Rules write it,
  [not an AI](docs/adr/0004-sentences-by-rules.md): the same sky always gives the same sentence. Under it there is the
  main thing of each other page, and the rest is a tap away.
- **The day as a line,** from sunrise to sunset: the light, the rain, the appointments, and where you are now. Drag it
  to see any other hour.
- **The sky behind it is the one outside.** The sun moves along its way, the moon has its true phase, and when it rains
  there, it rains in the app.
- **It works without an AI.** What only an AI can do is optional, and until there is one each of its pages says
  [what it waits for](docs/adr/0020-what-an-ai-does-waits-for-one-at-home.md).
- **The news end.** Twenty a day at most, from the sites you chose, with the minutes they take: «Quattro notizie, un
  minuto». When you have read them, that is it until tomorrow.
- **It opens without a network,** with the last report, and says how old the weather is.
- **It keeps itself up to date.** A new release reaches the server
  [by itself](docs/adr/0007-releases-reach-the-server.md), and an open app
  [starts again on it](docs/adr/0008-the-app-starts-again-by-itself.md), where it was.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/pages-dark.png" />
    <img src="docs/images/pages-light.png" alt="Four phones, each of a colour of its own. Notizie says “Four stories, one minute”, over the days one can go back to and the first titles, each with a bookmark. Casa says “All is well, a parcel today”, over a house with its three windows lit and a box at the door. Viaggi says “Fjords in 39 days, when you arrive the sun is up for eight hours”, over the light of here and of there. Meteo, at night, says “9 degrees, clear, it feels like 5” under the moon and the stars, over the line of tomorrow and six measures, from the wind to the moon" width="100%" />
  </picture>
</p>

## Where it stands

| Piece                                                                                                           | State                                                                                        |
| --------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Oggi: the sentence, the high and the low, the line, what comes next, and the main thing of each other page      | works                                                                                        |
| Meteo: how it is now and at any hour, hour by hour, and the next days, which open on their hours                | tried on a simulated iPhone, not on a real one yet                                           |
| The place that follows the phone                                                                                | tried on a simulated iPhone, not on a real one yet                                           |
| Agenda: the appointments of the week                                                                            | works                                                                                        |
| When to leave for an appointment that has an address, from [TomTom](https://developer.tomtom.com/)              | tried on made-up answers, not with a true key yet                                            |
| Notizie: a few stories a day, from the feeds of the sites you read, the one most of them tell first             | works                                                                                        |
| The stories of the days before, and the ones to keep                                                            | tried on a simulated iPhone, not on a real one yet                                           |
| Casa: what is not working at home, from a status page of [Uptime Kuma](https://github.com/louislam/uptime-kuma) | works; tried on three public status pages                                                    |
| Notices: the morning one and, for who wants it, one ten minutes before leaving for an appointment               | work; seen in Firefox on a computer, not on an iPhone yet                                    |
| The app on the Home Screen                                                                                      | tried on a simulated iPhone, not on a real one yet                                           |
| The deadlines, in Agenda                                                                                        | work, written from a chat with an assistant                                                  |
| Viaggi: the light and the weather there, the bookings, readable without a network                               | works, written from a chat with an assistant                                                 |
| Parcels, in Casa: what is on its way, from the mails of the couriers                                            | tried with an assistant and made-up parcels, not from real mails yet                         |
| The news chosen by an assistant, with a summary and a reason for each                                           | works                                                                                        |
| Soldi and Salute: the money and the health                                                                      | [their pages say what they wait for](docs/adr/0020-what-an-ai-does-waits-for-one-at-home.md) |

## Your data stays with you

- **It runs on your server,** behind your own login. There is no analytics, and the app talks to that server alone.
- **What leaves the server is little.** [Open-Meteo](https://open-meteo.com/) gets the coordinates of the town you chose
  and of your next trip, and the names you look for; in Italy and around it, as far as Zurich, Sarajevo and Tunis,
  [Meteo-Hub](https://meteohub.agenziaitaliameteo.it/) gets a square of 50 km around the town. If you let the phone say
  where it is, they get that point instead, to about a kilometre, and so does [Photon](https://photon.komoot.io/), which
  knows what the place is called; the app keeps only the last one. Each calendar is asked for at its own address; the
  notice goes through the maker of your browser, encrypted, so only your browser reads it; and the sites of the news are
  asked for what they have, once a day, without a word on who asks. Only if you give the app a key for it, TomTom gets
  the address you leave from and the ones of your next appointments, without their titles.
- **An assistant, if you connect one, sees the deadlines, the trips, the parcels and the news,** and nothing else: not
  the appointments, nor where you are. What it sees goes where it runs.
- **The code is public, the data is not.** What the app knows of you is in its database, and the secrets are in files on
  your server: [the rule](docs/adr/0009-public-code-private-data.md) is one of the decisions of the project.

## Run your own

It takes a machine that is always on, with Docker, and a reverse proxy with a login in front of it.
[docs/server.md](docs/server.md) goes one step at a time: the first release, the ones after it, and the way back.

## For developers

TypeScript everywhere: the api on Koa and Postgres, the app on Angular, and one contract between the two, checked at
every change. It has the same base as [menu](https://github.com/kKen94/menu), a recipe book that plans the week. You
need Node.js 26 (the exact version is in [.nvmrc](.nvmrc)) and Docker.

```sh
npm ci
npm run db:dev       # the development database, in Docker
npm run dev -w api   # the api
npm start -w client  # in another terminal: the app, on http://localhost:4200
```

[CONTRIBUTING.md](CONTRIBUTING.md) says how it is built and checked, [docs/architecture.md](docs/architecture.md) what
the pieces are, and [docs/adr](docs/adr/README.md) the reasons behind each decision.

## Licence

The code is under the [MIT](LICENSE) licence. The weather is by [Open-Meteo](https://open-meteo.com/), under
[CC BY 4.0](https://open-meteo.com/en/licence) and free for uses that are not commercial, and the measures of the
stations are gathered by [Meteo-Hub](https://meteohub.agenziaitaliameteo.it/) of Agenzia ItaliaMeteo, under
[CC BY](https://dati.agenziaitaliameteo.it/dataset/osservazioni-idro-meteo-stazioni-al-suolo). The name of the place a
phone is in is of [OpenStreetMap](https://www.openstreetmap.org/copyright), under the ODbL, read through
[Photon](https://photon.komoot.io/). The font is [Mona Sans](https://github.com/github/mona-sans), under the SIL Open
Font License, and most of the icons are [Tabler Icons](https://github.com/tabler/tabler-icons), under MIT: the app
carries their licences, and the ones of the packages it is made of, under `/licences`.
