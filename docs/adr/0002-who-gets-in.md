# 0002. Who gets in: the proxy's login for the app, a token for Claude

- **Status:** accepted, 2026-12-27
- **Criteria:** W1

## Context

The app opens from anywhere, so it is on the internet, and it is about one person's day. Claude has to reach it too, to
write the deadlines, and an MCP client cannot go through a login page.

## Options

1. **The reverse proxy's login for the pages and the api, and a token in the header for the MCP server.** There is no
   login to write in the app.
2. **A login inside the app,** with users and passwords in the database: a piece of security to write and to maintain.
3. **OAuth for the MCP server too.** More standard, and more to set up for one person.

## Decision

Option 1. Everything goes through the login but `/mcp`, where the api itself checks the token in the `Authorization`
header. The token never goes in an address, because addresses end up in logs.

## Consequences

- The app has no users: whoever gets past the login is in. Its port is open to the proxy alone.
- `/mcp` is the one door without the login, so what it opens on is small: the tools read and write the deadlines, and
  nothing else. A tool that reads the appointments, the place, or one day the money, is a new decision.
- The token is compared in constant time and never logged, and a request from a web page (`Origin`) is refused. Checked
  by the specs of the MCP server and by the smoke test on every release.
- When the login expires, the api's answers turn into its page: the app says so, and gives the way back in.
