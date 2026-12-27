import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { loadEnvironment } from '@configs';

/** A folder of secret files, written before the cases are collected, since VALID names two of them. */
const TOKENS = mkdtempSync(join(tmpdir(), 'report-env-spec-'));

/** The token in the valid set's file. */
const TOKEN = 'spec-token-0123456789abcdef0123456789';

/**
 * Writes a secret's file.
 *
 * @param name - the file's name.
 * @param text - what it holds.
 * @returns its path.
 */
function secretFile(name: string, text: string): string {
  const path = join(TOKENS, name);
  writeFileSync(path, text);
  return path;
}

/** A complete, valid set of the variables the api reads. */
const VALID = {
  NODE_ENV: 'production',
  PORT: '8080',
  LOG_LEVEL: 'warn',
  APP_VERSION: '1.4.0',
  REPORT_DATABASE_URL: 'postgres://report@db:5432/report',
  REPORT_CLIENT_DIR: '/app/client',
  REPORT_MCP_TOKEN_FILE: secretFile('valid', `${TOKEN}\n`),
  REPORT_PUBLIC_URL: 'https://report.example.com',
} as const;

/** The addresses in a calendars' file, as each line writes them. */
const CALENDARS = `
# Casa
https://calendar.test/private-1/basic.ics

  webcal://calendar.test/private-2/basic.ics  
https://calendar.test/private-1/basic.ics
`;

afterAll(() => {
  rmSync(TOKENS, { recursive: true, force: true });
});

describe('Given the environment variables the api reads', () => {
  describe('When all of them are valid', () => {
    it('Then they become the typed configuration, with the port as a number', () => {
      expect.assertions(1);

      expect(loadEnvironment({ ...VALID })).toEqual({
        nodeEnv: 'production',
        port: 8080,
        logLevel: 'warn',
        appVersion: '1.4.0',
        databaseUrl: 'postgres://report@db:5432/report',
        clientDir: '/app/client',
        mcpToken: TOKEN,
        calendarAddresses: [],
        publicUrl: 'https://report.example.com',
      });
    });

    it('Then a postgresql:// address is accepted too', () => {
      expect.assertions(1);

      expect(loadEnvironment({ ...VALID, REPORT_DATABASE_URL: 'postgresql://report@db/report' }).databaseUrl).toBe(
        'postgresql://report@db/report',
      );
    });

    it('Then the variables the api does not read are ignored', () => {
      expect.assertions(1);

      expect(loadEnvironment({ ...VALID, HOME: '/home/someone', PATH: '/usr/bin' })).toEqual(loadEnvironment(VALID));
    });
  });

  describe('When the client’s folder is left out outside production', () => {
    it.each(['development', 'test'])('Then NODE_ENV=%s starts without it, serving only the api', nodeEnv => {
      expect.assertions(1);

      expect(loadEnvironment({ ...VALID, NODE_ENV: nodeEnv, REPORT_CLIENT_DIR: undefined }).clientDir).toBeUndefined();
    });
  });

  describe('When the MCP token’s file is left out outside production', () => {
    it.each(['development', 'test'])('Then NODE_ENV=%s starts without it, with /mcp off', nodeEnv => {
      expect.assertions(1);

      expect(
        loadEnvironment({ ...VALID, NODE_ENV: nodeEnv, REPORT_MCP_TOKEN_FILE: undefined }).mcpToken,
      ).toBeUndefined();
    });
  });

  describe('When the MCP token’s file holds a bearer token of 32 characters or more', () => {
    it.each([
      ['the shortest', 'x'.repeat(32), 'x'.repeat(32)],
      ['hexadecimal, as openssl rand -hex 32 writes it', `${'a1'.repeat(32)}\n`, 'a1'.repeat(32)],
      ['base64 with its padding', `${'Ab+/'.repeat(8)}==`, `${'Ab+/'.repeat(8)}==`],
      ['base64url', `${'Ab-_'.repeat(8)}.~`, `${'Ab-_'.repeat(8)}.~`],
      ['written on Windows', `${'x'.repeat(32)}\r\n`, 'x'.repeat(32)],
      ['with blank lines after it', `${'x'.repeat(32)}\n\n\n`, 'x'.repeat(32)],
    ])('Then %s is the token, without the line breaks after it', (label, text, token) => {
      expect.assertions(1);

      expect(loadEnvironment({ ...VALID, REPORT_MCP_TOKEN_FILE: secretFile(label, text) }).mcpToken).toBe(token);
    });
  });

  describe('When one is missing', () => {
    it.each(Object.keys(VALID))('Then the api does not start, and the error names %s', key => {
      expect.assertions(2);
      const source = { ...VALID, [key]: undefined };

      expect(() => loadEnvironment(source)).toThrow('The environment is not valid, so the api does not start');
      expect(() => loadEnvironment(source)).toThrow(`at ${key}`);
    });
  });

  describe('When one has a wrong value', () => {
    it.each([
      ['PORT', 'abc'],
      ['PORT', '0'],
      ['PORT', '65536'],
      ['PORT', '80.5'],
      ['NODE_ENV', 'staging'],
      ['LOG_LEVEL', 'loud'],
      ['APP_VERSION', '   '],
      ['REPORT_DATABASE_URL', 'db:5432/report'],
      ['REPORT_DATABASE_URL', 'mysql://report@db/report'],
      ['REPORT_DATABASE_URL', 'xpostgres://report@db/report'],
      ['REPORT_DATABASE_URL', 'postgresqlx://report@db/report'],
      ['REPORT_CLIENT_DIR', ''],
      ['REPORT_CLIENT_DIR', '   '],
      ['REPORT_MCP_TOKEN_FILE', ''],
      ['REPORT_MCP_TOKEN_FILE', '   '],
      ['REPORT_MCP_TOKEN_FILE', join(TOKENS, 'missing')],
      ['REPORT_MCP_TOKEN_FILE', TOKENS],
      ['REPORT_PUBLIC_URL', 'report.example.com'],
      ['REPORT_PUBLIC_URL', 'http://report.example.com'],
      ['REPORT_CALENDARS_FILE', '   '],
      ['REPORT_CALENDARS_FILE', join(TOKENS, 'missing')],
    ])('Then %s=%j stops the start, and the error names it', (key, value) => {
      expect.assertions(1);

      expect(() => loadEnvironment({ ...VALID, [key]: value })).toThrow(`at ${key}`);
    });
  });

  describe('When REPORT_DATABASE_URL is wrong and holds a password', () => {
    it('Then the error names the variable, and never shows the password', () => {
      expect.assertions(2);

      const message = ((): string => {
        try {
          // A made-up password, which the scanner would report: the test needs one in the address.
          // secretlint-disable-next-line
          loadEnvironment({ ...VALID, REPORT_DATABASE_URL: 'mysql://report:not-for-the-log@db/report' });
          return 'no error';
        } catch (error: unknown) {
          return error instanceof Error ? error.message : String(error);
        }
      })();

      expect(message).toContain('at REPORT_DATABASE_URL');
      expect(message).not.toContain('not-for-the-log');
    });
  });

  describe('When the MCP token’s file holds no valid token', () => {
    it.each([
      ['empty', ''],
      ['only a line break', '\n'],
      ['31 characters', 'x'.repeat(31)],
      ['a space after the token', `${'x'.repeat(32)} `],
      ['a space inside the token', `${'x'.repeat(16)} ${'x'.repeat(16)}`],
      ['two tokens on two lines', `${'x'.repeat(32)}\n${'y'.repeat(32)}`],
      ['a character after the padding', `${'x'.repeat(32)}=x`],
      ['a quote', `${'x'.repeat(32)}"`],
    ])('Then a file with %s stops the start, and the error names the variable and the file', (label, text) => {
      expect.assertions(2);
      const path = secretFile(label, text);

      expect(() => loadEnvironment({ ...VALID, REPORT_MCP_TOKEN_FILE: path })).toThrow('at REPORT_MCP_TOKEN_FILE');
      expect(() => loadEnvironment({ ...VALID, REPORT_MCP_TOKEN_FILE: path })).toThrow(`The token's file ${path} must`);
    });

    it('Then the error never shows what the file holds', () => {
      expect.assertions(2);
      const path = secretFile('wrong', 'not-for-the-log, with a comma and spaces');

      const message = ((): string => {
        try {
          loadEnvironment({ ...VALID, REPORT_MCP_TOKEN_FILE: path });
          return 'no error';
        } catch (error: unknown) {
          return error instanceof Error ? error.message : String(error);
        }
      })();

      expect(message).toContain('at REPORT_MCP_TOKEN_FILE');
      expect(message).not.toContain('not-for-the-log');
    });
  });

  describe('When there is a file with the calendars’ addresses', () => {
    it('Then each address is read once, without the comments and the blank lines, over HTTPS', () => {
      expect.assertions(1);

      const path = secretFile('calendars', CALENDARS);

      expect(loadEnvironment({ ...VALID, REPORT_CALENDARS_FILE: path }).calendarAddresses).toEqual([
        'https://calendar.test/private-1/basic.ics',
        'https://calendar.test/private-2/basic.ics',
      ]);
    });

    it('Then an empty file is no calendars', () => {
      expect.assertions(1);

      const path = secretFile('no-calendars', '\n# Nessuno, per ora\n');

      expect(loadEnvironment({ ...VALID, REPORT_CALENDARS_FILE: path }).calendarAddresses).toEqual([]);
    });

    it.each(['http://calendar.test/not-for-the-log', 'not-for-the-log', 'file:///not-for-the-log'])(
      'Then a line with %s stops the start, and the error gives its number and not what it says',
      line => {
        expect.assertions(2);

        const path = secretFile('wrong-calendars', `https://calendar.test/ok\n${line}\n`);
        const start = (): unknown => loadEnvironment({ ...VALID, REPORT_CALENDARS_FILE: path });

        expect(start).toThrow(`Line 2 of the calendars' file ${path} must be an address that begins with https://`);
        expect(start).not.toThrow('not-for-the-log');
      },
    );

    it('Then a file that cannot be read stops the start, and the error says why', () => {
      expect.assertions(1);

      expect(() => loadEnvironment({ ...VALID, REPORT_CALENDARS_FILE: TOKENS })).toThrow(
        `The calendars' file ${TOKENS} cannot be read (EISDIR)`,
      );
    });
  });

  describe('When the MCP token’s file cannot be read', () => {
    it.each([
      ['it does not exist', 'missing', 'ENOENT'],
      ['it is a folder', '', 'EISDIR'],
    ])('Then the start stops when %s, and the error names the file and why', (_label, name, code) => {
      expect.assertions(1);
      const path = join(TOKENS, name);

      expect(() => loadEnvironment({ ...VALID, REPORT_MCP_TOKEN_FILE: path })).toThrow(
        `The token's file ${path} cannot be read (${code})`,
      );
    });
  });
});
