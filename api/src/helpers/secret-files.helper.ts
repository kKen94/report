import { readFileSync } from 'node:fs';
import { CONSTANTS } from '@constants';
import type { ProblemList } from '@models';

/**
 * Reads the token the MCP server's callers send. What is wrong with the file is said without what it holds.
 *
 * @param path - the token's file.
 * @param problems - where to say what is wrong with it.
 * @returns the token, without the line breaks after it; worth nothing when there is a problem.
 */
export function readMcpToken(path: string, problems: ProblemList): string {
  const { MIN_LENGTH, PATTERN, FILE_LINE_BREAKS } = CONSTANTS.MCP.TOKEN;
  const text = textOf("The token's file", path, problems);
  if (text === undefined) return '';
  const token = text.replace(FILE_LINE_BREAKS, '');
  if (token.length < MIN_LENGTH || !PATTERN.test(token)) {
    problems.addIssue(
      `The token's file ${path} must hold one token of ${MIN_LENGTH} characters or more, ` +
        'made of letters, digits and -._~+/ (openssl rand -hex 32 > the file writes one)',
    );
  }
  return token;
}

/**
 * Reads the calendars' secret addresses, one per line; blank lines and the ones that begin with `#` say nothing.
 *
 * @param path - the calendars' file.
 * @param problems - where to say what is wrong with it: a wrong line is named by its number.
 * @returns the addresses, over HTTPS.
 */
export function readCalendarAddresses(path: string, problems: ProblemList): string[] {
  const text = textOf("The calendars' file", path, problems) ?? '';
  const lines = text.split('\n').map(line => line.trim());
  return lines.flatMap((line, index) => {
    if (line === '' || line.startsWith('#')) return [];
    // Some calendars give the address for an app to subscribe to: it is the same file, over HTTPS.
    const address = line.replace(/^webcals?:/, 'https:');
    if (URL.canParse(address) && new URL(address).protocol === 'https:') return [address];
    // The line stays out of the message, which the log keeps: it may hold the secret of an address typed wrong.
    problems.addIssue(`Line ${index + 1} of the calendars' file ${path} must be an address that begins with https://`);
    return [];
  });
}

/**
 * @param name - how a problem calls the file.
 * @param path - the file.
 * @param problems - where to say that it cannot be read, and why.
 * @returns what it holds; nothing when it cannot be read.
 */
function textOf(name: string, path: string, problems: ProblemList): string | undefined {
  try {
    return readFileSync(path, 'utf8');
  } catch (error: unknown) {
    const { code } = error as NodeJS.ErrnoException;
    problems.addIssue(`${name} ${path} cannot be read (${String(code)})`);
    return undefined;
  }
}
