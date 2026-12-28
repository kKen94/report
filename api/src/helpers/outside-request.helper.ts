import { CONSTANTS } from '@constants';
import { HttpError, NotFoundError, type OutsideRequest, ServiceUnavailableError } from '@models';
import { mayGoOn } from './outside-hop.helper.ts';

/**
 * Asks a service outside for something and reads its answer, with a limit on how long it takes and on how long it is.
 *
 * An error names the service and never its address, which for a calendar is a secret: it says why in a word, such as
 * `ENOTFOUND` or `status 404`, and leaves out the errors of `fetch`, whose text can have the address in it.
 *
 * @param request - the address, the service's name and the type of the answer.
 * @returns the answer's text.
 * @throws NotFoundError when it says that what is asked for does not exist, if the request tells how it says so.
 * @throws ServiceUnavailableError when it does not answer in time, answers with an error, answers too much, or sends the
 * api where it may not go.
 */
export async function askOutside(request: OutsideRequest): Promise<string> {
  const { name, limit, timeoutMs, missing } = request;
  try {
    const response = await answerOf(request, AbortSignal.timeout(timeoutMs ?? CONSTANTS.OUTSIDE.TIMEOUT_MS));
    if (response.status === missing?.status) throw new NotFoundError(missing.message);
    if (!response.ok) throw new ServiceUnavailableError(`${name} answered with an error (status ${response.status})`);
    return await textUpTo(response, limit ?? CONSTANTS.OUTSIDE.MAX_BYTES, name);
  } catch (error: unknown) {
    if (error instanceof HttpError) throw error;
    throw new ServiceUnavailableError(`${name} does not answer (${reasonOf(error)})`);
  }
}

/**
 * Asks at an address and, when the answer only sends to another one, asks there.
 *
 * @param request - the address, the service's name and the type of the answer.
 * @param signal - stops it when its time is over, all the addresses together.
 * @param hops - how many times it may still be sent elsewhere.
 * @returns the answer.
 * @throws ServiceUnavailableError when it is sent where the api may not go, or too many times.
 */
async function answerOf(
  request: OutsideRequest,
  signal: AbortSignal,
  hops: number = CONSTANTS.OUTSIDE.MAX_HOPS,
): Promise<Response> {
  const { url, sentFrom, name, accept } = request;
  if (sentFrom !== undefined && !(await mayGoOn(sentFrom, url))) {
    throw new ServiceUnavailableError(`${name} sends the api to an address it may not call`);
  }
  const headers = { Accept: accept, 'User-Agent': CONSTANTS.OUTSIDE.USER_AGENT };
  const response = await fetch(url, { signal, headers, redirect: 'manual' });
  const next = response.headers.get('Location');
  if (response.status < 300 || response.status > 399 || next === null) return response;
  // Nobody reads it, and left there it would hold the connection.
  await response.body?.cancel();
  if (hops === 0) throw new ServiceUnavailableError(`${name} sends the api from one address to another without end`);
  return answerOf({ ...request, url: new URL(next, url), sentFrom: url }, signal, hops - 1);
}

/**
 * Reads an answer a piece at a time, and stops at the first one over the limit. Its text is read as the answer says it
 * is written: in UTF-8, unless it says something else.
 *
 * @param response - the answer.
 * @param limit - how many bytes it may have.
 * @param name - the service's name.
 * @returns the text.
 * @throws ServiceUnavailableError when it is longer.
 */
async function textUpTo(response: Response, limit: number, name: string): Promise<string> {
  const pieces: Uint8Array[] = [];
  let bytes = 0;
  // Node reads an answer's body a piece at a time, which the types of the browser do not know.
  for await (const piece of (response.body ?? []) as AsyncIterable<Uint8Array>) {
    bytes += piece.byteLength;
    if (bytes > limit) throw new ServiceUnavailableError(`${name} answered with more than ${limit} bytes`);
    pieces.push(piece);
  }
  const body = Buffer.concat(pieces);
  return decoderOf(response, body).decode(body);
}

/**
 * @param response - an answer.
 * @param body - what it holds.
 * @returns what reads its text; as UTF-8 when it does not say how it is written, or says a name nobody knows.
 */
function decoderOf(response: Response, body: Buffer): TextDecoder {
  const { CHARSET, XML_ENCODING, XML_LINE_BYTES } = CONSTANTS.OUTSIDE;
  const type = response.headers.get('Content-Type') ?? '';
  const [, name] = CHARSET.exec(type) ?? XML_ENCODING.exec(body.toString('latin1', 0, XML_LINE_BYTES)) ?? [];
  try {
    return new TextDecoder(name);
  } catch {
    return new TextDecoder();
  }
}

/**
 * @param error - why a request failed.
 * @returns the reason in a word: the system's code when there is one, or the kind of error.
 */
function reasonOf(error: unknown): string {
  const { cause, code, name } = error as { cause?: { code?: unknown }; code?: unknown; name?: unknown };
  return String([cause?.code, code].find(each => typeof each === 'string') ?? name);
}
