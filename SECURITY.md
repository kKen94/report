# Security

Found a way to harm the app, or the people who use it? Please do not open a public issue.
[Report it privately](https://github.com/kKen94/report/security/advisories/new) instead: only the maintainer reads it.
Say what you did, what happened, and which version it was: `GET /api/health` answers with it.

One person maintains the project in their spare time, so an answer can take a while. Only the latest version gets fixes.

## If you run your own

- **The login is the reverse proxy's.** Whoever reaches the app without passing through it reads everything: its port is
  for the proxy alone ([ADR 0002](docs/adr/0002-who-gets-in.md)).
- **`scripts/update.sh` installs what is on `main`** of the repository your image comes from, by itself. To choose what
  runs on your server, publish the image from a fork of your own.
- **An issue is public.** Before you paste a log or a file, take out the calendars' addresses, the tokens, the key of
  TomTom and the address next to it, where you are, and the names of your calendars and appointments. If a secret has
  already been seen, change it: a calendar can be given a new secret address, a key is made again on TomTom's site, and
  [docs/server.md](docs/server.md#the-reverse-proxy-and-the-assistant) says how to change the token.
