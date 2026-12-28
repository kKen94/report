import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';

// Where the tests find the files they read.

export const CLIENT_DIR = resolve(import.meta.dirname, '../../..');
export const APP_SRC = join(CLIENT_DIR, 'src/app');

/** The SDK orval generates from the contract: its code is orval's, so the rules do not walk it. */
export const GENERATED_DIR = join(APP_SRC, 'api/generated');

/** index.html, the page every address of the app opens. */
export const PAGE_FILE = join(CLIENT_DIR, 'src/index.html');

export const STYLES_FILE = join(CLIENT_DIR, 'src/styles.css');

/** The licences the app carries because the build leaves them out: the ones of what is not a script. */
export const LICENCES_DIR = join(CLIENT_DIR, 'public/licences');

/** public/theme.js, the script index.html runs before the first paint. */
export const THEME_FILE = join(CLIENT_DIR, 'public/theme.js');

/** public/service-worker.js, which the app registers, and the worker of Angular it starts. */
export const OUR_WORKER_FILE = join(CLIENT_DIR, 'public/service-worker.js');
export const ANGULAR_WORKER_FILE = createRequire(import.meta.url).resolve('@angular/service-worker/ngsw-worker.js');

/** ngsw-config.json, from which the build writes what Angular's worker keeps on the phone. */
export const WORKER_CONFIG_FILE = join(CLIENT_DIR, 'ngsw-config.json');

/** The specs that check the rules of the source files: they read them, and render nothing. */
export const ARCHITECTURE_SPECS = 'src/__tests__/architecture/**/*.spec.ts';
