import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FAKES } from '../support/paths.ts';

// What backup.db.spec.ts runs in the container of Postgres, next to the repo's own scripts.

/** Stand-ins for the clock and for Postgres's tools, for the specs that only look at which copies are kept. */
export const STAND_INS = readFileSync(join(FAKES, 'postgres-tools.sh'), 'utf8');

/** Lists the copies, and whatever else is in their folders, one path per line. */
export const LIST_COPIES = 'cd "${BACKUP_DIR}" && find . -type f -printf "%P\\n" | sort';

/**
 * Runs the service for four seconds, then tells it to stop as Docker does: once, and nobody else. Without `--foreground`
 * timeout tells its whole group as well. The script can hear it twice, and it ends with 143 when the second time cuts
 * short the wait of its trap. The pause it has to take along hears it too, so a script that forgot it would pass.
 */
export const SERVE_AND_STOP = 'timeout --foreground --preserve-status --kill-after=5 4 bash /scripts/backup.sh serve';

/**
 * Prints everything a database holds, tables and rows, as SQL; the two lines that change at every dump are left out.
 */
export const PRINT_CONTENT = "pg_dump --inserts | sed '/^.\\(un\\)\\{0,1\\}restrict /d'";
