import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { loadEnvironment } from '@configs';
import { CALENDARS_FILE, HOME_CALENDAR, WORK_CALENDAR } from '../mocks/calendar.mock.ts';
import { DEPARTURES_FILE, SETTINGS } from '../mocks/departure.mock.ts';
import { ENVIRONMENT } from '../mocks/environment.mock.ts';
import { BOOKS, CINEMA, NEWS_FILE } from '../mocks/news.mock.ts';
import { TOKEN } from '../mocks/secret.mock.ts';

describe('Given the environment variables the api reads', () => {
  // Written before the cases are collected, since some of them name its files.
  const folder = mkdtempSync(join(tmpdir(), 'report-env-spec-'));
  const valid = { ...ENVIRONMENT, REPORT_MCP_TOKEN_FILE: secretFile('valid', `${TOKEN}\n`) };

  /**
   * Writes a secret's file.
   *
   * @param name - the file's name.
   * @param text - what it holds.
   * @returns its path.
   */
  function secretFile(name: string, text: string): string {
    const path = join(folder, name);
    writeFileSync(path, text);
    return path;
  }

  afterAll(() => {
    rmSync(folder, { recursive: true, force: true });
  });

  describe('When all of them are valid', () => {
    it('Then they become the typed configuration, with the port as a number', () => {
      expect.assertions(1);

      expect(loadEnvironment({ ...valid })).toEqual({
        nodeEnv: 'production',
        port: 8080,
        logLevel: 'warn',
        appVersion: '1.4.0',
        databaseUrl: 'postgres://report@db:5432/report',
        clientDir: '/app/client',
        mcpToken: TOKEN,
        calendarAddresses: [],
        newsSites: [],
        publicUrl: 'https://report.example.com',
      });
    });

    it.each([
      ['https://uptime.example.com/status/casa', 'https://uptime.example.com/status/casa'],
      ['http://192.0.2.7:3001/status/home-lab/', 'http://192.0.2.7:3001/status/home-lab/'],
      ['', undefined],
    ])('Then the status page %j is %j: an empty one is none', (value, address) => {
      expect.assertions(1);

      expect(loadEnvironment({ ...valid, REPORT_STATUS_PAGE_URL: value }).statusPageUrl).toBe(address);
    });

    it.each([
      [
        { REPORT_MENU_URL: 'http://192.0.2.7:8080/' },
        { address: 'http://192.0.2.7:8080', pages: 'http://192.0.2.7:8080' },
      ],
      [
        { REPORT_MENU_URL: 'http://192.0.2.7:8080', REPORT_MENU_PAGES_URL: 'https://menu.example.com/' },
        { address: 'http://192.0.2.7:8080', pages: 'https://menu.example.com' },
      ],
      [{ REPORT_MENU_URL: '', REPORT_MENU_PAGES_URL: '' }, undefined],
      [{ REPORT_MENU_PAGES_URL: 'https://menu.example.com' }, undefined],
    ])('Then with %j menu is %j: a phone opens it where the api asks it, unless it is said', (variables, menu) => {
      expect.assertions(1);

      expect(loadEnvironment({ ...valid, ...variables }).menu).toEqual(menu);
    });

    it('Then a postgresql:// address is accepted too', () => {
      expect.assertions(1);

      expect(loadEnvironment({ ...valid, REPORT_DATABASE_URL: 'postgresql://report@db/report' }).databaseUrl).toBe(
        'postgresql://report@db/report',
      );
    });

    it('Then the variables the api does not read are ignored', () => {
      expect.assertions(1);

      expect(loadEnvironment({ ...valid, HOME: '/home/someone', PATH: '/usr/bin' })).toEqual(loadEnvironment(valid));
    });
  });

  describe('When the client’s folder is left out outside production', () => {
    it.each(['development', 'test'])('Then NODE_ENV=%s starts without it, serving only the api', nodeEnv => {
      expect.assertions(1);

      expect(loadEnvironment({ ...valid, NODE_ENV: nodeEnv, REPORT_CLIENT_DIR: undefined }).clientDir).toBeUndefined();
    });
  });

  describe('When the MCP token’s file is left out outside production', () => {
    it.each(['development', 'test'])('Then NODE_ENV=%s starts without it, with /mcp off', nodeEnv => {
      expect.assertions(1);

      expect(
        loadEnvironment({ ...valid, NODE_ENV: nodeEnv, REPORT_MCP_TOKEN_FILE: undefined }).mcpToken,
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

      expect(loadEnvironment({ ...valid, REPORT_MCP_TOKEN_FILE: secretFile(label, text) }).mcpToken).toBe(token);
    });
  });

  describe('When one is missing', () => {
    it.each(Object.keys(valid))('Then the api does not start, and the error names %s', key => {
      expect.assertions(2);
      const source = { ...valid, [key]: undefined };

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
      ['REPORT_MCP_TOKEN_FILE', join(folder, 'missing')],
      ['REPORT_MCP_TOKEN_FILE', folder],
      ['REPORT_PUBLIC_URL', 'report.example.com'],
      ['REPORT_PUBLIC_URL', 'http://report.example.com'],
      ['REPORT_CALENDARS_FILE', '   '],
      ['REPORT_CALENDARS_FILE', join(folder, 'missing')],
      ['REPORT_NEWS_FILE', '   '],
      ['REPORT_NEWS_FILE', join(folder, 'missing')],
      ['REPORT_DEPARTURES_FILE', join(folder, 'missing')],
      ['REPORT_STATUS_PAGE_URL', 'https://uptime.example.com'],
      ['REPORT_STATUS_PAGE_URL', 'https://uptime.example.com/dashboard'],
      ['REPORT_STATUS_PAGE_URL', 'uptime.example.com/status/casa'],
      ['REPORT_STATUS_PAGE_URL', 'ftp://uptime.example.com/status/casa'],
      ['REPORT_STATUS_PAGE_URL', 'https://uptime.example.com/status/casa?a=1'],
      ['REPORT_STATUS_PAGE_URL', 'https://uptime.example.com/status/casa/../../api'],
      ['REPORT_MENU_URL', 'menu.example.com'],
      ['REPORT_MENU_URL', 'https://menu.example.com/oggi'],
      ['REPORT_MENU_URL', 'https://somebody@menu.example.com'],
      ['REPORT_MENU_PAGES_URL', 'javascript:alert(1)'],
    ])('Then %s=%j stops the start, and the error names it', (key, value) => {
      expect.assertions(1);

      expect(() => loadEnvironment({ ...valid, [key]: value })).toThrow(`at ${key}`);
    });
  });

  describe('When REPORT_STATUS_PAGE_URL is the address of another page', () => {
    it('Then the error says what the one of a status page looks like', () => {
      expect.assertions(1);

      expect(() => loadEnvironment({ ...valid, REPORT_STATUS_PAGE_URL: 'https://uptime.example.com' })).toThrow(
        'Must be a status page of Uptime Kuma: https://<host>/status/<slug>',
      );
    });
  });

  describe('When REPORT_DATABASE_URL is wrong and holds a password', () => {
    it('Then the error names the variable, and never shows the password', () => {
      expect.assertions(2);

      const message = ((): string => {
        try {
          // A made-up password, which the scanner would report: the test needs one in the address.
          // secretlint-disable-next-line
          loadEnvironment({ ...valid, REPORT_DATABASE_URL: 'mysql://report:not-for-the-log@db/report' });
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

      expect(() => loadEnvironment({ ...valid, REPORT_MCP_TOKEN_FILE: path })).toThrow('at REPORT_MCP_TOKEN_FILE');
      expect(() => loadEnvironment({ ...valid, REPORT_MCP_TOKEN_FILE: path })).toThrow(`The token's file ${path} must`);
    });

    it('Then the error never shows what the file holds', () => {
      expect.assertions(2);
      const path = secretFile('wrong', 'not-for-the-log, with a comma and spaces');

      const message = ((): string => {
        try {
          loadEnvironment({ ...valid, REPORT_MCP_TOKEN_FILE: path });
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

      const path = secretFile('calendars', CALENDARS_FILE);

      expect(loadEnvironment({ ...valid, REPORT_CALENDARS_FILE: path }).calendarAddresses).toEqual([
        HOME_CALENDAR,
        WORK_CALENDAR,
      ]);
    });

    it('Then an empty file is no calendars', () => {
      expect.assertions(1);

      const path = secretFile('no-calendars', '\n# Nessuno, per ora\n');

      expect(loadEnvironment({ ...valid, REPORT_CALENDARS_FILE: path }).calendarAddresses).toEqual([]);
    });

    it.each(['http://calendar.test/not-for-the-log', 'not-for-the-log', 'file:///not-for-the-log'])(
      'Then a line with %s stops the start, and the error gives its number and not what it says',
      line => {
        expect.assertions(2);

        const path = secretFile('wrong-calendars', `https://calendar.test/ok\n${line}\n`);
        const start = (): unknown => loadEnvironment({ ...valid, REPORT_CALENDARS_FILE: path });

        expect(start).toThrow(`Line 2 of the calendars' file ${path} must be an address that begins with https://`);
        expect(start).not.toThrow('not-for-the-log');
      },
    );

    it('Then a file that cannot be read stops the start, and the error says why', () => {
      expect.assertions(1);

      expect(() => loadEnvironment({ ...valid, REPORT_CALENDARS_FILE: folder })).toThrow(
        `The calendars' file ${folder} cannot be read (EISDIR)`,
      );
    });
  });

  describe('When there is a file with the sites of the news', () => {
    it('Then each site has what it is about, in as many words as it takes, and its address', () => {
      expect.assertions(1);

      const path = secretFile('news', NEWS_FILE);

      expect(loadEnvironment({ ...valid, REPORT_NEWS_FILE: path }).newsSites).toEqual([CINEMA, BOOKS]);
    });

    it('Then an empty file is no sites', () => {
      expect.assertions(1);

      const path = secretFile('no-news', '\n# Nessuno, per ora\n');

      expect(loadEnvironment({ ...valid, REPORT_NEWS_FILE: path }).newsSites).toEqual([]);
    });

    it.each([
      'https://cinema.example',
      'Cinema',
      'Cinema http://cinema.example',
      'Cinema https://',
      'Cinema https://cinema.example ogni giorno',
    ])('Then the line «%s» stops the start, and the error gives its number', line => {
      expect.assertions(1);

      const path = secretFile('wrong-news', `Libri https://libri.example\n\n${line}\n`);

      expect(() => loadEnvironment({ ...valid, REPORT_NEWS_FILE: path })).toThrow(
        `Line 3 of the news sites' file ${path} must say what the site is about, and then its address, ` +
          'which begins with https://',
      );
    });
  });

  describe('When there is a file with what the departures need', () => {
    it('Then it has the key of TomTom, and the address one leaves from', () => {
      expect.assertions(1);

      const path = secretFile('departures', DEPARTURES_FILE);

      expect(loadEnvironment({ ...valid, REPORT_DEPARTURES_FILE: path }).departures).toEqual(SETTINGS);
    });

    it('Then an empty file is a report that does not say when to leave', () => {
      expect.assertions(1);

      const path = secretFile('no-departures', '\n# Per ora no\n');

      expect(loadEnvironment({ ...valid, REPORT_DEPARTURES_FILE: path }).departures).toBeUndefined();
    });

    it.each([
      ['the key alone', 'una-chiave-finta'],
      ['the address alone', 'Via dei Tigli 3, Borgo'],
      ['the two the wrong way round', 'Via dei Tigli 3, Borgo\nuna-chiave-finta'],
      ['a town of one word', 'una-chiave-finta\nBorgo'],
      ['a line too many', `${DEPARTURES_FILE}Via Lunga 12, Borgo`],
    ])('Then %s stops the start, and the error does not show what the file holds', (_case, text) => {
      expect.assertions(2);

      const path = secretFile('wrong-departures', text);
      const load = (): unknown => loadEnvironment({ ...valid, REPORT_DEPARTURES_FILE: path });

      expect(load).toThrow(`The departures' file ${path} must hold two lines, the key of TomTom and then the address`);
      expect(load).not.toThrow(/finta|Tigli|Borgo/);
    });
  });

  describe('When the MCP token’s file cannot be read', () => {
    it.each([
      ['it does not exist', 'missing', 'ENOENT'],
      ['it is a folder', '', 'EISDIR'],
    ])('Then the start stops when %s, and the error names the file and why', (_label, name, code) => {
      expect.assertions(1);
      const path = join(folder, name);

      expect(() => loadEnvironment({ ...valid, REPORT_MCP_TOKEN_FILE: path })).toThrow(
        `The token's file ${path} cannot be read (${code})`,
      );
    });
  });
});
