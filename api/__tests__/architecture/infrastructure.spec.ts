import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { REPO_ROOT } from '../support/paths.ts';
import { requireDir } from './_helpers.ts';
import { PINNED_ACTION, PINNED_IMAGE, REQUIRED_VARIABLE } from './_rules.ts';

// The files that say what runs and where: the Dockerfile, the compose files and the CI's workflows. A tag can be moved
// to other code, a digest or a commit cannot, so every image and every action is pinned. And what two of them both
// say, the Node version or the database's image, must not drift apart. The api is the workspace with the test runner.

/**
 * Reads a file of the repo.
 *
 * @param file - its path from the repo's root.
 * @returns its text.
 */
function read(file: string): string {
  return readFileSync(join(REPO_ROOT, file), 'utf8');
}

/**
 * Lists the values of a key in a YAML file, read line by line, a comment after the value included: the files it reads
 * write each of these keys on one line.
 *
 * @param text - the YAML.
 * @param key - the key, such as `image` or `uses`.
 * @returns the values, in order.
 */
function valuesOf(text: string, key: string): string[] {
  return [...text.matchAll(new RegExp(`^\\s*(?:- )?${key}:\\s*(.+?)\\s*$`, 'gm'))].map(match => match[1] ?? '');
}

/**
 * Reads the Node image the Dockerfile builds from, the default of its `NODE_IMAGE` argument.
 *
 * @returns the image, or `''` when the Dockerfile does not set one.
 */
function dockerfileNodeImage(): string {
  return /^ARG NODE_IMAGE=(\S+)$/m.exec(read('Dockerfile'))?.[1] ?? '';
}

describe('Given the files that say what runs and where', () => {
  describe('When a compose file names an image', () => {
    it.each(['compose.yaml', 'compose.dev.yaml'])(
      'Then every image of %s is pinned by digest, or is a variable that must be set',
      file => {
        expect.assertions(2);
        const images = valuesOf(read(file), 'image');

        expect(images.length).toBeGreaterThan(0);
        expect(images.filter(image => !PINNED_IMAGE.test(image) && !REQUIRED_VARIABLE.test(image))).toEqual([]);
      },
    );
  });

  describe('When a service of production writes its log', () => {
    it('Then the log has a limit, which Docker does not set by itself', () => {
      expect.assertions(3);
      const compose = read('compose.yaml');

      expect(valuesOf(compose, 'max-size')).toEqual(['10m']);
      expect(valuesOf(compose, 'image')).toHaveLength(3);
      expect(valuesOf(compose, 'logging')).toEqual(['*logging', '*logging', '*logging']);
    });
  });

  describe('When the Dockerfile names its base image', () => {
    it('Then every stage starts from its Node image, pinned by digest', () => {
      expect.assertions(2);
      const stages = [...read('Dockerfile').matchAll(/^FROM\s+(?:--platform=\S+\s+)?(\S+)/gm)].map(match => match[1]);

      expect(PINNED_IMAGE.test(dockerfileNodeImage())).toBe(true);
      expect(new Set(stages)).toEqual(new Set(['${NODE_IMAGE}']));
    });
  });

  describe('When the CI uses an action', () => {
    it('Then every action of every workflow is pinned by commit, with its version in a comment', () => {
      expect.assertions(2);
      const workflows = readdirSync(requireDir(join(REPO_ROOT, '.github/workflows'))).filter(name =>
        /\.ya?ml$/.test(name),
      );
      const actions = workflows.flatMap(name => valuesOf(read(`.github/workflows/${name}`), 'uses'));

      expect(actions.length).toBeGreaterThan(0);
      expect(actions.filter(action => !PINNED_ACTION.test(action))).toEqual([]);
    });
  });

  describe('When two files say the same thing', () => {
    it('Then the image runs the Node version of .nvmrc', () => {
      expect.assertions(1);

      expect(dockerfileNodeImage()).toMatch(new RegExp(`^node:${read('.nvmrc').trim().replaceAll('.', '\\.')}-`));
    });

    it('Then the CI installs the Node version of .nvmrc, and names no other', () => {
      expect.assertions(2);
      const workflow = read('.github/workflows/ci.yaml');

      expect(valuesOf(workflow, 'node-version-file')).toEqual(['.nvmrc']);
      expect(valuesOf(workflow, 'node-version')).toEqual([]);
    });

    it('Then production runs the database image that development and the tests run, and copies the database with it', () => {
      expect.assertions(2);
      const production = valuesOf(read('compose.yaml'), 'image').filter(image => !REQUIRED_VARIABLE.test(image));

      expect(production).toHaveLength(2);
      expect(new Set(production)).toEqual(new Set(valuesOf(read('compose.dev.yaml'), 'image')));
    });

    it.each([
      ['MCP token', 'REPORT_MCP_TOKEN_FILE', 'mcp-token', 'mcp-token', '**/mcp-token'],
      ['calendars’ addresses', 'REPORT_CALENDARS_FILE', 'calendars', '/calendars', 'calendars'],
      ['sites of the news', 'REPORT_NEWS_FILE', 'news', '/news', 'news'],
      ['key of TomTom', 'REPORT_DEPARTURES_FILE', 'departures', '/departures', 'departures'],
    ])(
      'Then the image reads the %s where compose mounts them, from a file git and the image never see',
      (_secret, variable, file, inGit, inImage) => {
        expect.assertions(5);
        const pattern = new RegExp(`^\\s+${variable}=/run/secrets/([\\w-]+)(?: \\\\)?$`, 'm');
        const secret = pattern.exec(read('Dockerfile'))?.[1] ?? '';
        const compose = read('compose.yaml');

        expect(secret).not.toBe('');
        expect(compose).toMatch(new RegExp(`^ {4}secrets:\\n(?: {6}- \\w+\\n)*? {6}- ${secret}$`, 'm'));
        expect(compose).toMatch(new RegExp(`^ {2}${secret}:\\n {4}file: \\./${file}$`, 'm'));
        expect(read('.gitignore').split('\n')).toContain(inGit);
        expect(read('.dockerignore').split('\n')).toContain(inImage);
      },
    );

    it('Then the copies of the database, and what the update remembers, reach neither git nor the image', () => {
      expect.assertions(3);
      const update = read('scripts/update.sh');

      expect(/^state=(\S+)$/m.exec(update)?.[1]).toBe('update-state');
      expect(read('.gitignore').split('\n')).toEqual(expect.arrayContaining(['backups/', 'update-state/']));
      expect(read('.dockerignore').split('\n')).toEqual(expect.arrayContaining(['backups', 'update-state']));
    });
  });

  describe('When a reference is not pinned', () => {
    it.each([
      'pgvector/pgvector:0.8.7-pg18-trixie',
      'pgvector/pgvector@sha256:ab49524d18df7200b74ac9a475e1db6297fc1eb57da4c214c63d10ecc4b754fa',
      'pgvector/pgvector:0.8.7-pg18-trixie@sha256:ab49',
      '${REPORT_IMAGE}',
      '${REPORT_IMAGE:-report:latest}',
    ])('Then the image %s is caught', image => {
      expect.assertions(1);

      expect(PINNED_IMAGE.test(image) || REQUIRED_VARIABLE.test(image)).toBe(false);
    });

    it.each([
      'actions/checkout@v7',
      'actions/checkout@v7.0.1 # v7.0.1',
      'actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1',
      'actions/checkout@3d3c42e5 # v7.0.1',
    ])('Then the action %s is caught', action => {
      expect.assertions(1);

      expect(PINNED_ACTION.test(action)).toBe(false);
    });
  });
});
