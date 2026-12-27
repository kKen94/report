# 0007. Releases reach the server by themselves

- **Status:** accepted, 2026-12-27
- **Criteria:** M2, M3, W2

## Context

The CI builds, checks and publishes an image for every commit on `main`. Somebody then has to install it, with the same
handful of steps every time. The repository is public, so anybody can open a pull request; and the api applies the
migrations when it starts, so going back to the image before does not bring the data back.

## Options

1. **The server pulls.** Its scheduler runs a script every 5 minutes, which asks GitHub for the newest commit of `main`
   and installs its image. Nothing outside the server holds a key to it, and no port is opened.
2. **The CI pushes,** over SSH or through a webhook. Some minutes faster, but a key to the server lives in GitHub, and
   the server has to listen to the outside.
3. **A CI runner on the server.** In a public repository the code of a pull request could reach it, and Docker with it.
4. **By hand.** Nothing to build, and every push waits for a person.

## Decision

Option 1, with [scripts/update.sh](../../scripts/update.sh), as in
[menu](https://github.com/kKen94/menu/blob/main/docs/adr/0017-releases-reach-the-server-by-themselves.md):

- **only the image is automatic.** `compose.yaml` and the server's scripts say what runs there and with which rights:
  when a commit changes one of them, the script stops, names it, and a person installs it;
- **a copy of the database comes first:** no copy, no release;
- **the release is judged by what answers.** The app must say that it is the new commit and that its database is there.
  Otherwise the previous image comes back, and that commit is not tried again;
- **every run says how it went** to a monitor, which also notices a run that never happens.

## Consequences

- A push on `main` that passes the CI is on the server about ten minutes later: `main` is always ready to go out. The
  way back is a new commit.
- Whoever can write on `main`, or in one of the packages and actions the build uses, decides what runs next to the data.
  So the GitHub account needs two-step verification, the actions are pinned by commit and the packages by the lockfile,
  no update of theirs enters by itself, and the container has no privileges.
- That is enough for the weather and the appointments. Before the pages on money and on health, this decision is taken
  again ([0009](0009-public-code-private-data.md)).
- Checked by `api/__tests__/scripts/update.spec.ts`, which runs the script with stand-ins for docker and curl through
  every way a run can end.
