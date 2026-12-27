import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { INSTALLED_PAGE, MANIFEST, ORIGIN } from '../mocks/installed-app.mock';
import { ANGULAR_WORKER_FILE, OUR_WORKER_FILE } from './paths';

/** A request with its address worked out from the app's, as in a browser: Node has no page to start from. */
class PageRequest extends Request {
  constructor(input: string | Request, init?: RequestInit) {
    super(typeof input === 'string' ? new URL(input, ORIGIN) : input, init);
  }
}

/** One of the browser's caches, by address. */
class FakeCache {
  private readonly answers = new Map<string, Response>();

  match(request: Request): Promise<Response | undefined> {
    return Promise.resolve(this.answers.get(request.url)?.clone());
  }

  put(request: Request, answer: Response): Promise<void> {
    this.answers.set(request.url, answer);
    return Promise.resolve();
  }

  keys(): Promise<Request[]> {
    return Promise.resolve([...this.answers.keys()].map(url => new Request(url)));
  }
}

/** What the network does with a request for this path. */
type Network = (path: string) => Promise<Response>;

/** The app as installed on a phone, with its service worker running: what a page or a request gets. */
export interface InstalledApp {
  /** Opens a page of the app from scratch. */
  open(path: string): Promise<string>;
  /** Asks the server for something, from a page of the app. */
  ask(path: string): Promise<string>;
  /** Looks for another release, as the app does when the api runs one; whether it has come down. */
  update(): Promise<boolean>;
  /** Whether the app is still on the phone. */
  isInstalled(): boolean;
  /** From now on the network does this. */
  setNetwork(network: Network): void;
}

/** One of the pages of the app that are open, for its service worker. */
class FakeClient {
  /** What the worker has told it. */
  readonly told: { type: string; result?: boolean }[] = [];

  postMessage(message: { type: string; result?: boolean }): void {
    this.told.push(message);
  }
}

/** Installs the app, runs its service worker as the browser does, and opens it once with the network. */
export async function installApp(): Promise<InstalledApp> {
  const files: Record<string, string> = { '/ngsw.json': JSON.stringify(MANIFEST), '/index.html': INSTALLED_PAGE };
  let network: Network = path =>
    Promise.resolve(new Response(files[path] ?? 'the page of the server', { headers: { 'Content-Type': 'json' } }));
  let isInstalled = true;
  const caches = new Map<string, FakeCache>();
  const handlers = new Map<string, (event: object) => void>();
  const page = new FakeClient();
  const scope = createContext({
    Client: FakeClient,
    Headers,
    Request: PageRequest,
    Response,
    URL,
    setTimeout: globalThis.setTimeout,
    clearTimeout: globalThis.clearTimeout,
    registration: {
      scope: `${ORIGIN}/`,
      unregister: (): Promise<void> => {
        isInstalled = false;
        return Promise.resolve();
      },
    },
    clients: { get: () => Promise.resolve(undefined), matchAll: () => Promise.resolve([page]) },
    caches: {
      open: (name: string): Promise<FakeCache> => {
        const cache = caches.get(name) ?? new FakeCache();
        caches.set(name, cache);
        return Promise.resolve(cache);
      },
      keys: () => Promise.resolve([...caches.keys()]),
      delete: (name: string) => Promise.resolve(caches.delete(name)),
      match: async (request: string | Request): Promise<Response | undefined> => {
        for (const cache of caches.values()) {
          const kept = await cache.match(new PageRequest(typeof request === 'string' ? request : request.url));
          if (kept) return kept;
        }
        return undefined;
      },
    },
    addEventListener: (type: string, handler: (event: object) => void) => handlers.set(type, handler),
    fetch: (request: Request) => network(new URL(request.url).pathname),
    importScripts: () => runInContext(readFileSync(ANGULAR_WORKER_FILE, 'utf8'), scope) as unknown,
  });
  scope['self'] = scope;
  runInContext(readFileSync(OUR_WORKER_FILE, 'utf8'), scope);

  const request = async (path: string, mode: string, accept: string): Promise<string> => {
    const answer = new Promise<Response>(respondWith => {
      const event = {
        clientId: mode === 'navigate' ? '' : 'the page',
        request: { url: `${ORIGIN}${path}`, method: 'GET', mode, headers: new Headers({ accept }) },
        respondWith,
        waitUntil: (): undefined => undefined,
      };
      handlers.get('fetch')?.(event);
    });
    return (await answer).text();
  };
  let asked = 0;
  const app: InstalledApp = {
    isInstalled: () => isInstalled,
    update: async (): Promise<boolean> => {
      asked += 1;
      page.told.length = 0;
      await new Promise<void>(done => {
        const event = {
          data: { action: 'CHECK_FOR_UPDATES', nonce: asked },
          source: page,
          waitUntil: (work: Promise<void>): void => void work.then(done),
        };
        handlers.get('message')?.(event);
      });
      return page.told.some(({ type, result }) => type === 'OPERATION_COMPLETED' && result === true);
    },
    open: path => request(path, 'navigate', 'text/html'),
    ask: path => request(path, 'cors', 'application/json'),
    setNetwork: next => {
      network = next;
    },
  };
  await app.open('/');
  return app;
}
