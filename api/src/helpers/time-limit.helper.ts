import { Script, createContext } from 'node:vm';

/**
 * Puts a limit on how long some work may take, when the work is a single long step: nothing in the same thread can stop
 * it, not even a timer, so a loop of a library that never ends would hold the whole server. V8 stops it, as long as a
 * script of its own begins it.
 *
 * @param timeoutMs - how long each piece of work may take.
 * @returns what does a piece of work and gives its result; it throws an error when the time is over, and the work itself
 * cannot catch it.
 */
export function timeLimit(timeoutMs: number): <T>(work: () => T) => T {
  const context = createContext({});
  const script = new Script('work()');
  return <T>(work: () => T): T => {
    context['work'] = work;
    return script.runInContext(context, { timeout: timeoutMs }) as T;
  };
}
