# 0018. What there is to eat stays in menu

- **Status:** accepted, 2026-12-28
- **Criteria:** M1

## Context

With [0017](0017-what-there-is-to-eat-from-menu.md) report had a page, Cena, for the dinner and the shopping list of
menu, another app on the same server. The two are installed on the same phone, and next to menu the page said the same
things with less: nothing in it could be ticked, moved or cooked from.

## Options

1. **Keep the page.** The dinner is in the report of the day, and with it come the answers of another app to follow, two
   settings on the server and the words for whatever may be missing.
2. **Leave what there is to eat to menu.** One thing less to maintain, and one more app to open to know it.

## Decision

Option 2. report has a page for what no other app of the person says already.

## Consequences

- The page, the requests to menu and their two settings are gone, and so is the criterion H3. A server that still has
  `REPORT_MENU_URL` in its `.env` can leave it there: nobody reads it.
- The history has them, for whoever wants the dinner in the report: they came with one commit, and left with one.
