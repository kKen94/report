# 0001. The same base as menu, with its checks from the first commit

- **Status:** accepted, 2026-12-27
- **Criteria:** M1, M2

## Context

[menu](https://github.com/kKen94/menu), a recipe book that plans the week, already runs on a server like the one report
is for: an app installed on the phone, an api, a database, an MCP server for Claude, copies every night, releases that
install themselves. One person maintains both.

## Options

1. **The same base, copied.** Whoever knows one knows the other, and what one learns the other takes. A fix to the base
   has to be made twice.
2. **One repository for both,** or a package they share. A fix is made once, but each release of one touches the other,
   and the two have different lives.
3. **Another base,** made for pages that mostly read. Lighter at first, and everything around it to do again.

## Decision

Option 1: TypeScript in npm workspaces, `dto`, `api` and `client`; Koa, Postgres and Drizzle; zoneless Angular with
Tailwind; the contract written by the api and approved by hand; the same checks before a commit and in the CI. Its
reasons are in [menu's own decisions](https://github.com/kKen94/menu/blob/main/docs/adr/README.md).

## Consequences

- The architecture specs, the lint rules and 100% coverage are there from the first commit: `npm run verify` runs them
  all.
- The two run side by side on a server, each with its own containers and its own database.
- A fix to the base in one is a thing to look at in the other: nothing reminds of it.
