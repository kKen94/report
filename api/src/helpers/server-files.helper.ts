import { readFileSync } from 'node:fs';
import { CONSTANTS } from '@constants';
import type { DepartureSettings, NewsSettings, ProblemList } from '@models';

/**
 * Reads the token the MCP server's callers send. What is wrong with the file is said without what it holds.
 *
 * @param path - the token's file.
 * @param problems - where to say what is wrong with it.
 * @returns the token, without the line breaks after it; nothing when the file is empty, and there is no MCP server.
 */
export function readMcpToken(path: string, problems: ProblemList): string | undefined {
  const { MIN_LENGTH, PATTERN, FILE_LINE_BREAKS } = CONSTANTS.MCP.TOKEN;
  const token = (textOf("The token's file", path, problems) ?? '').replace(FILE_LINE_BREAKS, '');
  if (token === '') return undefined;
  if (token.length < MIN_LENGTH || !PATTERN.test(token)) {
    problems.addIssue(
      `The token's file ${path} must hold one token of ${MIN_LENGTH} characters or more, ` +
        'made of letters, digits and -._~+/ (openssl rand -hex 32 > the file writes one); or nothing',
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
  return linesOf("The calendars' file", path, problems).flatMap(({ line, number }) => {
    // Some calendars give the address for an app to subscribe to: it is the same file, over HTTPS.
    const address = line.replace(/^webcals?:/, 'https:');
    if (URL.canParse(address) && new URL(address).protocol === 'https:') return [address];
    // The line stays out of the message, which the log keeps: it may hold the secret of an address typed wrong.
    problems.addIssue(`Line ${number} of the calendars' file ${path} must be an address that begins with https://`);
    return [];
  });
}

/**
 * Reads the sites whose news the person wants, one per line: what the site is about, then its address. A line that begins
 * with `-` has the words of what they do not want of any site, with a comma between them. Blank lines and the ones that
 * begin with `#` say nothing.
 *
 * @param path - the sites' file.
 * @param problems - where to say what is wrong with it: a wrong line is named by its number.
 * @returns the sites, in the order they are written, and the words.
 */
export function readNewsSettings(path: string, problems: ProblemList): NewsSettings {
  const { SITE_LINE, UNWANTED_MARK, UNWANTED_WORD } = CONSTANTS.NEWS;
  const lines = linesOf("The news sites' file", path, problems);
  return {
    sites: lines.flatMap(({ line, number }) => {
      if (line.startsWith(UNWANTED_MARK)) return [];
      const [, topic = '', address = ''] = SITE_LINE.exec(line) ?? [];
      if (URL.canParse(address)) return [{ topic, address }];
      problems.addIssue(
        `Line ${number} of the news sites' file ${path} must say what the site is about, and then its address, ` +
          'which begins with https://',
      );
      return [];
    }),
    unwanted: lines.flatMap(({ line, number }) => {
      if (!line.startsWith(UNWANTED_MARK)) return [];
      const words = line.slice(UNWANTED_MARK.length).split(',');
      if (words.every(word => UNWANTED_WORD.test(word))) return words.map(word => word.trim());
      problems.addIssue(
        `Line ${number} of the news sites' file ${path} must have, after its ${UNWANTED_MARK}, the words of what to ` +
          'leave out, with a comma between them',
      );
      return [];
    }),
  };
}

/**
 * Reads what it takes to say when to leave: TomTom's key, and on the next line the address one leaves from. Blank lines
 * and the ones that begin with `#` say nothing.
 *
 * @param path - the departures' file.
 * @param problems - where to say what is wrong with it, without what it holds.
 * @returns the key and the address; nothing when the file is empty.
 */
export function readDepartureSettings(path: string, problems: ProblemList): DepartureSettings | undefined {
  const [key, home, ...others] = linesOf("The departures' file", path, problems).map(({ line }) => line);
  if (key === undefined) return undefined;
  // A key has no spaces, and an address has some: the two the wrong way round are found out here.
  if (!/\s/.test(key) && home !== undefined && /\s/.test(home) && others.length === 0) return { key, home };
  problems.addIssue(
    `The departures' file ${path} must hold two lines, the key of TomTom and then the address one leaves from, ` +
      'with its street and its town; or nothing',
  );
  return undefined;
}

/**
 * @param name - how a problem calls the file.
 * @param path - the file.
 * @param problems - where to say that it cannot be read, and why.
 * @returns its lines that say something, each with its number.
 */
function linesOf(name: string, path: string, problems: ProblemList): { line: string; number: number }[] {
  const lines = (textOf(name, path, problems) ?? '').split('\n');
  return lines
    .map((line, index) => ({ line: line.trim(), number: index + 1 }))
    .filter(({ line }) => line !== '' && !line.startsWith('#'));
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
