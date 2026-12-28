# 0017. What there is to eat comes from menu

- **Status:** superseded by [0018](0018-what-there-is-to-eat-stays-in-menu.md)
- **Criteria:** H3, D3, R1, W3

## Context

The page Cena says what there is for dinner, and what is left to buy for it. [menu](https://github.com/kKen94/menu), a
recipe book that plans the week, knows both: it has the plan of the days, and the shopping list with the recipe each
line is for. The two apps are of the same person and run on the same server, each with its own database. menu has two
doors: the api its own pages use, which the login of the reverse proxy stands in front of, and an MCP server behind a
token, made for Claude.

## Options

1. **The browser asks menu.** Nothing to write in the api, but the app would talk to another server besides its own
   (W3), menu would have to let it, and without a network there would be no dinner.
2. **The api asks menu's MCP server.** It works from anywhere, and it takes one more secret, which also writes recipes.
3. **The api asks menu's own api,** inside the server, where no login is in the way: the plan of seven days from today,
   and the shopping list. No secret, and two requests a minute between neighbours.

## Decision

Option 3. The configuration is the address the api finds menu at and, when a phone opens it at another one, that one
too. The page is only read: each of its parts leads to the page of menu where it is changed.

## Consequences

- The shopping list is not ticked here. menu's own page ticks it without a network, inside a shop, and a second place to
  tick from would have to agree with the first.
- The page says what menu knows, and no more. A line that waits to be looked for at home is not called missing, and an
  empty list is «Niente da comprare», never «Hai tutto».
- The amounts are left out: how two recipes add up is a rule of menu's, and it would be here a second time. The names
  are the ones menu writes, «Uovo» when one is enough and «Uova» otherwise, so the page does not say one for many.
- The two apps are released apart. An answer of another shape stops in the integration: the page keeps what menu said
  last, with its hour, and the log says it once. A part of the shop with a new name does not hide the rest of the list.
- Nothing is saved: after a restart the first look asks again. The plan holds for the seven days menu told of, and after
  them the page says that nobody knows. The shopping list changes every day: once it is older than ten minutes, the
  sentence says when it was read, in place of what is missing.
