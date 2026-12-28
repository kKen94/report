# 0014. Parcels come from the mails, and Claude reads them

- **Status:** accepted, 2026-12-28; on hold until there is an AI at home,
  [0020](0020-what-an-ai-does-waits-for-one-at-home.md)
- **Criteria:** H2, R2, W1, W4, M2

## Context

What is on its way is told in mails: the shop says that it has sent it, the courier when it comes, the place it is
picked up at until when it keeps it. The page Casa has to say what comes today, and what has to be picked up before it
goes back.

## Options

1. **A service that follows a parcel by its code.** One account more, a code to copy by hand every time, and no free
   plan that fits: seen on 27 December 2026, [Ship24](https://www.ship24.com/pricing) gives 10 parcels a month and
   [17TRACK](https://www.17track.net/en/api) a trial.
2. **Rules in the api that read the mailbox.** One for each shop and each courier, to mend whenever a mail changes, and
   the server holds the key to all of somebody's mail.
3. **Claude reads the mails,** which it reaches by itself when the person lets it, and writes what it finds with the
   tools of the MCP server.

## Decision

Claude. The api knows of a parcel what the page says of it, and never reaches the mailbox. That a parcel has arrived is
ticked in the app.

## Consequences

- What the page knows is as old as the last time Claude had a look: every morning, when it has a task for it. A parcel
  whose day has gone by says so, instead of going away.
- **No link of a mail is ever kept or shown.** False mails of couriers, with a link to pay for a parcel that is held,
  are everywhere, and Claude can be deceived as a person can. The api refuses a text with a web address in it, also when
  it is written without its beginning, so the most a false mail can do is to put a line on a page, with nothing to tap.
- An old mail does not bring back a parcel that has arrived: it is remembered for two months, by its code. One without a
  code could be another of the same name, and would be added again: Claude reads which ones have arrived, and is told to
  write nothing for them.
- The same parcel told twice is written once: it is the one with the same code, or with the same name while one of the
  two has no code yet.
- The day of a parcel is counted in the place of the report, also on a trip, while the parcel is at home.
