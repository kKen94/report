# Run it on a server

report runs in three containers: the app, its database, and one that copies the database every night. This page sets
them up, keeps them on the newest release, and says how to go back. It takes a machine that is always on, with Docker
and its Compose plugin, and a reverse proxy with a login in front of it.

The CI ([ci.yaml](../.github/workflows/ci.yaml)) runs `npm run verify` on every push and pull request. For every commit
on `main` it then builds the production image ([Dockerfile](../Dockerfile)), starts it with
[compose.yaml](../compose.yaml), runs the smoke test on it, restores a copy of its database and, only if all of that
passes, publishes it to the GitHub Container Registry as `ghcr.io/kken94/report:<commit>`, for amd64 and arm64. The
server looks for it every 5 minutes and installs it by itself, so a release is there about ten minutes after the push,
and the apps that are open start again on it ([ADR 0007](adr/0007-releases-reach-the-server.md),
[ADR 0008](adr/0008-the-app-starts-again-by-itself.md)).

## The first time

In a folder of the server that only one user can change, the one that will run the updates: whoever writes there can do
what Docker can.

1. The server's files, from the commit to release. Everybody can read them, because the `backup` service runs as a user
   of its own:

   ```bash
   for file in compose.yaml scripts/backup.sh scripts/restore.sh scripts/update.sh; do
     curl --fail --location --create-dirs --output "$file" "https://raw.githubusercontent.com/kKen94/report/<commit>/$file"
   done
   chmod 755 scripts && chmod 644 compose.yaml scripts/*.sh
   ```

2. `.env`, which only its owner reads (`chmod 600 .env`), with:
   - `REPORT_IMAGE`, the line in the summary of the CI's run;
   - `REPORT_DB_PASSWORD`, from `openssl rand -hex 32`: Postgres takes the password the first time it starts, and keeps
     it;
   - `REPORT_PUBLIC_URL`, the `https://` address the app opens at: the services that carry the morning notice ask who
     sends it;
   - `REPORT_STATUS_PAGE_URL`, optional: the address of a status page of
     [Uptime Kuma](https://github.com/louislam/uptime-kuma), `https://<host>/status/<slug>`, for the page Casa: each
     group of the status page is a window of the house. The app's container has to reach it, and whoever reaches it
     reads it, since a status page asks for no login;
   - `REPORT_HEARTBEAT_URL`, optional: the address of a push monitor of Uptime Kuma, which hears from every update and
     raises the alarm when one fails or none comes;
   - `COMPOSE_PROJECT_NAME`, only where Docker Compose already runs a project called `report`: another name for this
     one, or Docker takes the containers of the two for the same ones, and replaces them.
3. `mcp-token`, the token an assistant sends to the MCP server, which only the image's user (uid 1000) reads. Without an
   assistant an empty file is enough, `touch mcp-token && sudo chown 1000:1000 mcp-token`: the MCP server is off, and
   what only an assistant writes, the deadlines, the trips and the parcels, says what it waits for. With one,
   `(umask 077 && openssl rand -hex 32 > mcp-token) && sudo chown 1000:1000 mcp-token`.
4. `calendars`, the secret address of each calendar, one per line, which only that same user reads:
   `(umask 077 && nano calendars) && sudo chown 1000:1000 calendars`. In Google Calendar it is in the settings of a
   calendar, the "Secret address in iCal format". Whoever has it reads that calendar, so it goes nowhere else. An empty
   file is a report without appointments.
5. `news`, the sites the news come from, one per line, which that same user reads too:
   `(umask 077 && nano news) && sudo chown 1000:1000 news`. A line is what the site is about, in words of your own, and
   then the address of the site or of its feed, `Cinema https://<site>`. The app picks the stories of different topics
   in turn, in the order of the file. Give each topic some sites, and not two alone: on a holiday most of them are
   silent, and when a topic has nothing its places go to the others. A site on anything at all gives stories on
   anything. A line that begins with `-` has the words of what you do not care about, with a comma between them, such as
   `- scherma, gossip`: a story with a word that begins so is left out. An empty file is a report without news.
6. `departures`, what it takes to say when to leave for an appointment, by car, which that same user reads too:
   `(umask 077 && nano departures) && sudo chown 1000:1000 departures`. On the first line a key of
   [TomTom](https://developer.tomtom.com/), which is free and asks for no payment card; on the second the address you
   leave from, with its street and its town. TomTom then gets that address and the ones of your next appointments, and
   never their titles ([ADR 0016](adr/0016-when-to-leave-by-car-from-home.md)). An empty file is a report that does not
   say it, and asks nobody.
7. `backups`, the folder of the copies of the database, which only the user that takes them (uid 999) reads and writes:
   `mkdir -m 700 backups && sudo chown 999:999 backups`. The copy off the machine is left to the server's own backup.
8. `compose.override.yaml`, what depends on the machine: how the reverse proxy reaches `app`, for example a port.
9. `docker compose up --detach --wait`, which returns once the app and its database are healthy and the first copy has
   been taken, and restored to try it.
10. From a clone of the repo, `SMOKE_MCP_TOKEN="$(sudo cat <folder>/mcp-token)"`
    [scripts/smoke-test.sh](../scripts/smoke-test.sh) `<address> <commit>`, where `<folder>` is the server's folder of
    the steps above, against the address the reverse proxy reaches the app at: the public address asks for the login
    first, everywhere but on `/mcp`. A token that could not be read leaves the variable empty, and the smoke test stops
    there; when the file is empty, and the MCP server off, it goes on and says so.
11. In the server's scheduler, `bash <folder>/scripts/update.sh` every 5 minutes, as the user of the folder. GitHub
    answers 60 questions an hour to an address without an account, and a run asks one. The push monitor waits 20
    minutes, with no retries: a release that has to go back takes longer than a run with nothing to do.

After a change to `calendars`, to `news`, to `departures` or to `mcp-token`,
`docker compose up --detach --force-recreate app` reads them again; after one to `.env`, `docker compose up --detach` is
enough.

## Every release after it

[scripts/update.sh](../scripts/update.sh) asks GitHub for the newest commit of `main`. When its image is there, it takes
a copy of the database, starts the new release and asks the app for its version; when the answer is not the new commit,
it puts the previous release back, and leaves that commit alone. What it did is in `update-state/update.log`.

- **"Release … waits for a person, to install: …":** the commit changed `compose.yaml` or a script of the server, which
  say what runs there and with which rights. Read the difference, repeat step 1 for that commit, then
  `docker compose up --detach --wait`: the next run finds the files equal, and releases the image.
- **"Release … did not start. … is back":** the app's last lines are in `update-state/update.log`. The next commit is
  tried as usual; to try the same one again, delete `update-state/failed`.
- **To go back to older code,** revert the commit on `main`. An api that is older than the database's tables does not
  know the newer ones: when a migration came in between, write the one that undoes it.
- **To work on the server by hand,** first pause the scheduler's task, or a release may start in the middle.

## Going back to a copy

The `backup` service copies the database every night, and keeps the copies of the last 7 days, of the last 4 Sundays and
of the last 3 first days of the month, plus the last 5 taken before a release.
`docker compose exec backup ls -R /backups` lists them. With the scheduler's task paused:

1. `docker compose exec backup bash /scripts/restore.sh daily/<day>.dump report_restored` restores one into a new
   database, next to the live one, and shows the rows of each table, restored and live;
2. `docker compose stop app`;
3. this swaps the two:

   ```bash
   docker compose exec backup psql --dbname postgres \
     --command 'ALTER DATABASE report RENAME TO report_damaged' \
     --command 'ALTER DATABASE report_restored RENAME TO report'
   ```

4. `docker compose start app`: the api applies the migrations the copy does not have yet;
5. when everything is there, `docker compose exec backup dropdb report_damaged`. What was written after the copy is only
   in that database, so look there first;
6. on each device that gets the notices, switch them off and on again in the app's settings: the copy may not have its
   address, and the app cannot know.

## The reverse proxy and the assistant

The reverse proxy sends every path through the login. If it adds a `Permissions-Policy` of its own, that one has to
leave `geolocation` to the app, or no phone can say where it is. With an assistant, `/mcp` alone goes to the app without
it, because the assistant sends the token instead; without one there is no reason to open that door.

Any program that speaks [MCP](https://modelcontextprotocol.io) can be the assistant, one that runs at home too: it needs
the public address followed by `/mcp`, and the request header `authorization` set to `Bearer <token>`. In claude.ai that
is a custom connector. In Claude Code, `read -rs REPORT_MCP_TOKEN` takes the token without showing it or keeping it in
the shell's history; then
`claude mcp add --transport http report <address>/mcp --header "Authorization: Bearer ${REPORT_MCP_TOKEN}"` and
`unset REPORT_MCP_TOKEN`. To change the token, write `mcp-token` again (`sudo rm mcp-token` first), run
`docker compose up --detach --force-recreate app`, and give the assistant the new header.

An assistant writes in the app when somebody asks it to. For what changes every day, give it a task for the morning,
after six there where the report is, when the news of the day are in, such as: «Read the mails of the couriers and of
the shops that came since yesterday, and write in report the parcels on their way. Then choose the news of the day.» For
the parcels it needs its own way into the mailbox.

## The production image on this machine

The steps of [the first time](#the-first-time) also try the image on a developer's machine, in the repo's folder, where
the server's files already are, and git ignores the others: an image built here,
`docker build --build-arg APP_VERSION=local --tag report:local .`, with `REPORT_IMAGE=report:local`, and an override
that publishes `127.0.0.1:3000:3000`. `docker compose down --volumes` removes the containers and the data afterwards.

## When something does not start

- **`docker compose up` stops with "bind source path does not exist":** `mcp-token`, `calendars`, `news`, `departures`,
  `backups` or `scripts` is not there; write it as in [The first time](#the-first-time).
- **The app exits with "The token's file … cannot be read (EACCES)", or says it of another file:** the image's user, uid
  1000, cannot read it; `sudo chown 1000:1000 mcp-token calendars news departures`.
- **The app exits with "Line … of the calendars' file … must be an address that begins with https://":** that line is
  something else. The message does not show it, because it may hold a secret.
- **The app exits with "Line … of the news sites' file …":** on that line the address is not the last word, does not
  begin with `https://`, or has nothing before it. On one that begins with `-`, there is no word before or after a
  comma.
- **The app exits with "The departures' file … must hold two lines":** it holds something else than a key and, on the
  next line, an address of more than a word.
- **No appointment says when to leave:** the app's log says at the start whether TomTom is asked, then when it does not
  answer, or does not know the address you leave from. Of a single appointment it does not know the address, or it is
  farther than 150 km from there. The calendar has to say the street with its number, or with the postcode, and the
  town, as in `Via Lunga 12, Borgo`: a text without a number, or with a link in it, is not asked for.
- **A site gives no news:** early in the morning the app's log says which one was not read, and why. One that answers
  with a page needs the address of its feed, when the page does not name it.
- **The `backup` service is unhealthy, and logs "Permission denied":** its user, uid 999, cannot write in `backups`
  (`sudo chown 999:999 backups`), or cannot read `scripts` (`chmod 755 scripts && chmod 644 scripts/*.sh`).
