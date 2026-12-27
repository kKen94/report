# 0004. The sentences are written by rules, not by an AI

- **Status:** accepted, 2026-12-27
- **Criteria:** D1, D4, M2

## Context

The first page says the day in one sentence, such as «Esci prima delle 14, poi piove». It has to be true at any hour,
without a network too, and be the same in the app and in the notice of the morning.

## Options

1. **Rules on the hours of the forecast.** Each kind of day has its sentences. There are only as many as somebody has
   written.
2. **A language model** that reads the forecast and writes. More varied, and now and then wrong about an hour, which is
   the one thing the sentence is for. It costs something at every report, and gets to know the person's day.
3. **No sentence:** numbers and icons, as everywhere.

## Decision

Option 1. The api writes the sentences of the next days all together, each with the moment it begins to be true. The app
shows the one of the moment it looks at, and the notice takes the one of the morning.

## Consequences

- The sentence changes as the day goes on without asking the server, so an app without a network still says the right
  one.
- The same sky gives the same sentence, so the specs can try every kind of day, hour by hour.
- A kind of day nobody thought of gets a plain sentence, never a wrong one. A new sentence is a rule and its test.
