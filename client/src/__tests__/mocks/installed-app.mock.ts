import { createHash } from 'node:crypto';

/** Angular's worker prepares the app at once on localhost, and in its idle time anywhere else. */
export const ORIGIN = 'http://localhost';

/** The page of the release installed on the phone. */
export const INSTALLED_PAGE = 'the page kept on the phone';

/** The page of the release that comes after it. */
export const NEXT_PAGE = 'the page of the next release';

/** What the build writes in ngsw.json, for an app of one page: the release installed. */
export const MANIFEST = {
  configVersion: 1,
  index: '/index.html',
  navigationRequestStrategy: 'performance',
  navigationUrls: [
    { positive: true, regex: '^\\/.*$' },
    { positive: false, regex: '^\\/api\\/.*$' },
  ],
  assetGroups: [{ name: 'app', installMode: 'prefetch', updateMode: 'prefetch', urls: ['/index.html'], patterns: [] }],
  hashTable: { '/index.html': createHash('sha1').update(INSTALLED_PAGE).digest('hex') },
};

/** The same for the release that comes after it. */
export const NEXT_MANIFEST = {
  ...MANIFEST,
  hashTable: { '/index.html': createHash('sha1').update(NEXT_PAGE).digest('hex') },
};

/** The time a page waits for the network, in milliseconds. */
export const PAGE_LIMIT_MS = 3_000;
