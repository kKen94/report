/** What the server has from the repo: scripts/update.sh compares these files with every new commit. */
export const SERVER_FILES = ['compose.yaml', 'scripts/backup.sh', 'scripts/restore.sh', 'scripts/update.sh'] as const;

/** The release the server runs at first, and two later ones: commits, as forty digits. */
export const COMMITS = { running: 'a'.repeat(40), next: 'b'.repeat(40), later: 'c'.repeat(40) } as const;

/** How the messages name them: their first seven digits. */
export const SHORT_COMMITS = {
  running: COMMITS.running.slice(0, 7),
  next: COMMITS.next.slice(0, 7),
  later: COMMITS.later.slice(0, 7),
} as const;
