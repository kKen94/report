# 0009. The code is public, the data is not

- **Status:** accepted, 2026-12-27
- **Criteria:** W1, W2, W3

## Context

report knows where somebody is and whom they meet, and one day what they spend and how they sleep. Its code is of use to
others, and worth showing. The two go together only if nothing private ever enters the repository, where what has been
seen once cannot be taken back.

## Options

1. **A public repository, with a line between the code and the data.** It takes discipline, at every commit.
2. **A private repository.** Nothing to separate and nothing to show; the server needs a key to download its releases,
   and a secret written in the code is a mistake there too.
3. **A public base, and a private repository for the delicate pages.** Two sets of checks and two releases to keep in
   step, from the first day.

## Decision

Option 1. The line is this:

| Where                              | What                                                                                                      |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------- |
| In the repository                  | the code, the names of the services it can talk to, and data that is made up                              |
| In the database                    | whatever says something about the person, their rules included: which shop is which expense, which doctor |
| In files on the server, not in git | the tokens and the secret addresses                                                                       |
| Nowhere                            | the title of an appointment, a name or an address in a log                                                |

A rule with somebody's name in it is data, not code. A page that is private even to describe can still get a repository
of its own, when its turn comes.

## Consequences

- secretlint reads every file before a commit and in the CI, and git ignores the files that hold secrets. No program
  tells a real name from a made-up one: whoever writes a test or takes a picture does.
- A secret that slips through is changed, not only deleted: git remembers.
- Anybody can read how the app defends itself, so it has to hold up all the same. The door without the login is one,
  `/mcp` ([0002](0002-who-gets-in.md)).
- The weak point is not the code that is read, it is the code that arrives: a release installs itself
  ([0007](0007-releases-reach-the-server.md)). **Before the pages on money and on health** there are three things to
  decide: whether a person approves each release, how the server checks that an image really comes from this repository,
  and what Claude may read.
