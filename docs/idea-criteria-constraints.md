# Idea, criteria and constraints

## The idea

One page to open in the morning, which says what matters about the day: the weather where you are, your appointments,
what is due. It says it in a sentence, and draws it as a line from the sunrise to the sunset. The other things a person
looks at every day come one page at a time, each with its own colour.

It is for one person, on a server of their own. The code is open, for whoever wants theirs.

## What it has to do

The decisions already made, written so that they can be checked. The other documents cite them by their code.

### The day

| Code | Criterion                                                                                                                                                                          |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1   | The first page says the day in one sentence, true at the moment it is read.                                                                                                        |
| D2   | The day is also a line, from the sunrise to the sunset, with the light, the rain, the appointments and the moment it is.                                                           |
| D3   | What the app does not know, it says: how old the weather is, which calendar has not answered. A missing value is no zero, and an empty page says why it is, and what it waits for. |
| D4   | The sentence comes in the morning too, as a notice, at the time chosen.                                                                                                            |
| D5   | An appointment with an address says when to leave for it, by car and with the traffic. What is not known is not said. Who wants it gets a notice shortly before, once.             |
| D6   | A strong wind is said as the rain is, with its hours and its gusts, in the app and in the morning notice.                                                                          |
| D7   | The first page sums up: of each other page it says the main thing, in large letters, and opens it.                                                                                 |
| D8   | The weather has a page: any hour of the day by going along the line, a day of hours from now, and the next days, each with its hours.                                              |

### The place

| Code | Criterion                                                                                                         |
| ---- | ----------------------------------------------------------------------------------------------------------------- |
| P1   | Every hour, and which day is today, are the ones of the place chosen: never the phone's, never the server's.      |
| P2   | The place changes in the app, by looking for its name.                                                            |
| P3   | For who wants it, it is where the phone is. Only about where that is goes outside, and only the last one is kept. |

### On a trip, and at home

| Code | Criterion                                                                                                                            |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------ |
| T1   | A trip is all on the phone, so it reads without a network: where to sleep, what to keep at hand, the light there on any of its days. |
| T2   | The last day to cancel a stay without paying is said two days before, and it ends when it does there.                                |
| H1   | What stops working at home is said by the app and by the morning notice, and so is that nobody knows.                                |
| H2   | A parcel says when it comes. The morning notice says it on that day, and the last day to pick one up two days before.                |

### The news

| Code | Criterion                                                                                                                |
| ---- | ------------------------------------------------------------------------------------------------------------------------ |
| N1   | The news end: twenty a day at most, of different topics, and never the same one twice. The page says how long they take. |
| N2   | A story with one of the words written for what one does not care about is not there.                                     |
| N3   | The news of the last two weeks can be opened again, and one that is saved stays until it is taken off.                   |
| N4   | The first story is the main one: the one the most sites tell, if any, unless an assistant has chosen.                    |

### What it reads and what it writes

| Code | Criterion                                                                                                                                                                   |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1   | The calendars, the status page of the services at home and the sites of the news are only read.                                                                             |
| R2   | The deadlines, the trips and the parcels are written from a chat with an assistant, which can choose the news too; the deadlines and the parcels are ticked off in the app. |
| R3   | Whatever needs an AI waits for one that runs at home. The rest of the app never depends on it.                                                                              |

### Whoever it is about

| Code | Criterion                                                                                                                                  |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| W1   | Nobody gets in without the login. An assistant gets in with a token, and reaches the deadlines, the trips, the parcels and the news alone. |
| W2   | The code is public. No personal data, no secret and no address of a server is ever in the repository.                                      |
| W3   | The app talks to its own server alone, and what that server asks outside says as little as it can.                                         |
| W4   | What a stranger writes, a site or a mail, is text to read: no link of a mail is ever kept, and nothing of it becomes an order.             |
| W5   | A page loads and runs the files of the app alone, and no other site can show it inside its own.                                            |

### On the phone

| Code | Criterion                                                                                                                        |
| ---- | -------------------------------------------------------------------------------------------------------------------------------- |
| A1   | It installs on the Home Screen, and opens without a network on the last report.                                                  |
| A2   | A new release is on the screen as soon as the server has it. Nobody closes the app for it, and it never interrupts.              |
| A3   | It follows the phone, light or dark. Every text has a contrast of at least 4.5 to 1, and whoever asks for less motion gets none. |

### Who maintains it

| Code | Criterion                                                                                     |
| ---- | --------------------------------------------------------------------------------------------- |
| M1   | One person can maintain it: `npm run verify` runs on their machine the same checks as the CI. |
| M2   | The services it uses cost nothing.                                                            |
| M3   | A release needs nobody, comes after a copy of the database, and can be undone.                |

## The pages, in order

| Page         | What it shows                                                                               | State                   |
| ------------ | ------------------------------------------------------------------------------------------- | ----------------------- |
| Oggi, Agenda | the day in a sentence and as a line, the main thing of each other page; the appointments    | works                   |
| Meteo        | the hours, the next days with theirs, how it feels, the rain, the wind, the damp, the sun   | works                   |
| Partenze     | in the agenda, when to leave to be there on time, by car                                    | works                   |
| Notizie      | a few titles a day, from the sites one reads, picked by a rule; the ones to keep            | works                   |
| Casa         | what is not working at home                                                                 | works                   |
| Scadenze     | in the agenda, what is due, to tick off                                                     | works with an assistant |
| Pacchi       | in the page of home, what is on its way                                                     | works with an assistant |
| Viaggi       | the light and the weather of the place, the bookings and the last days to cancel them       | works with an assistant |
| Soldi        | what was spent, the subscriptions, what to set aside for the taxes, and some advice on them | has its page, and waits |
| Salute       | the sleep, the steps, a summary of the week                                                 | has its page, and waits |

What works with an assistant is on hold on the server it is made for, until there is an AI at home
([ADR 0020](adr/0020-what-an-ai-does-waits-for-one-at-home.md)); so are Soldi and Salute, and before them there are
decisions to take on how a release arrives and on who reads what ([ADR 0009](adr/0009-public-code-private-data.md)).

## The constraints, with their numbers

Checked on 27 and 28 December 2026.

| What                                   | Limit                                                                                                                                                                                                 | What follows                                                                                                                                                           |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Weather, from Open-Meteo               | [fewer than 10,000 calls a day](https://open-meteo.com/en/terms), for uses that are not commercial, with a link to it                                                                                 | It is asked for every 10 minutes and kept: about 2,000 calls a day, with the ones for the points of the stations                                                       |
| Where a phone is, on the web           | only while the app is open, and after a yes, which an iPhone [keeps for a day](https://bugs.webkit.org/show_bug.cgi?id=275479)                                                                        | The morning notice is for the last place the app was opened in ([0021](adr/0021-the-place-follows-the-phone.md))                                                       |
| The name of a place, from Photon       | free, [for fair use](https://photon.komoot.io/), with no promise that it answers                                                                                                                      | It is asked for only after a move of two kilometres, and without an answer the place is «qui»                                                                          |
| The weather stations, from Meteo-Hub   | those of Italy, [under CC BY](https://dati.agenziaitaliameteo.it/dataset/osservazioni-idro-meteo-stazioni-al-suolo): most are read within half an hour, the volunteers' once an hour                  | They put right the temperatures of the next hours, and the page names them; elsewhere there are none                                                                   |
| GitHub, without an account             | [60 requests an hour](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api) from one address                                                                               | The server looks for a release every 5 minutes, with one request                                                                                                       |
| Notices on the iPhone                  | [only for an app on the Home Screen](https://webkit.org/?p=13878), after a tap                                                                                                                        | The settings ask for them with a button                                                                                                                                |
| The secret address of a calendar       | [whoever has it reads the calendar](https://support.google.com/calendar/answer/37648?hl=en)                                                                                                           | It is a secret, in a file on the server ([0006](adr/0006-calendars-by-secret-address.md))                                                                              |
| A status page of Uptime Kuma           | it gives [the last 100 checks](https://github.com/louislam/uptime-kuma/blob/2.5.13/server/routers/status-page-router.js) of each service, a minute old at most, and its groups, 5 minutes old at most | Since when a service is down is remembered by the api; a new group is there a few minutes later                                                                        |
| The feed of a site                     | of 23 known sites, tried on 28 December 2026, 14 could be read: 6 of the others name no feed in their page, and 3 refuse a program                                                                    | The file can have the address of the feed itself; a site that is not read is named in the log ([0013](adr/0013-a-few-news-that-end.md))                                |
| The roads and the traffic, from TomTom | free for [20,000 requests a month](https://docs.tomtom.com/pricing) of each kind, with a key                                                                                                          | It is asked for the five nearest appointments, every hour and then every ten minutes: about 5,000 a month at most ([0016](adr/0016-when-to-leave-by-car-from-home.md)) |
| Following a parcel by its code         | free for [10 parcels a month](https://www.ship24.com/pricing), or [as a trial](https://www.17track.net/en/api)                                                                                        | An assistant reads the mails of the couriers ([0014](adr/0014-parcels-from-the-mails.md))                                                                              |
| An installed app on the iPhone         | it stays in memory for days, and keeps the icon it was added with                                                                                                                                     | The app looks for a new release by itself ([0008](adr/0008-the-app-starts-again-by-itself.md))                                                                         |

## Still open

- **The notice on a real iPhone,** the app on its Home Screen and the place that follows it: tried so far on a simulated
  one.
- **When to leave, with a true key of TomTom:** tried so far on made-up answers.
