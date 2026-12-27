// The app's service worker: Angular's, with a net under it.
//
// Angular's opens every page from the copy on the phone, so the app is there at once whatever the signal is, and brings
// a new release down meanwhile. It asks the network through `self.fetch`, replaced here before it starts, because of two
// things it takes badly:
//
// - An answer to ngsw.json, the list of the files of a release, that is not the app's. While the app is away, or once the
//   login has expired, what stands in front of the server answers by itself, and a 404 is for Angular's worker the order
//   to remove the app from the phone. Here it is no answer at all, as without a network.
// - A release that comes down in part. From then on, until the browser stops it, Angular's worker leaves every page to
//   the network. Here what is on the phone takes the place of a network that is missing, late or without the app.
const PAGE_LIMIT_MS = 3000;

const ask = self.fetch;

self.fetch = async (request, options) => {
  const isPage = request.mode === 'navigate';
  const isList = new URL(request.url).pathname === '/ngsw.json';
  try {
    const answer = await (isPage ? inTime(ask(request, options)) : ask(request, options));
    if (isList ? !isOfApp(answer) : isPage && isAway(answer)) throw new TypeError('The app is away.');
    return answer;
  } catch (error) {
    const kept = await caches.match(isPage ? '/index.html' : request, { ignoreVary: true });
    if (kept) return kept;
    throw error;
  }
};

// Where the signal is weak, as on a train, the network neither answers nor fails.
function inTime(answer) {
  const limit = new Promise((_resolve, reject) => {
    setTimeout(() => reject(new TypeError('The network did not answer in time.')), PAGE_LIMIT_MS);
  });
  return Promise.race([answer, limit]);
}

// A login answers with a page of its own, or with a 401.
function isOfApp(answer) {
  return answer.ok && (answer.headers.get('Content-Type') ?? '').includes('json');
}

// The login's answer to a page leads to the login: it goes through.
function isAway(answer) {
  return answer.status === 404 || answer.status >= 500;
}

importScripts('./ngsw-worker.js');
