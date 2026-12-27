import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LICENCES_DIR, STYLES_FILE } from '../support/paths';

/**
 * @param name - the name of a package.
 * @returns its licence, as the package has it.
 */
function licenceOf(name: string): string {
  const folder = dirname(createRequire(import.meta.url).resolve(`${name}/package.json`));
  return readFileSync(join(folder, 'LICENSE'), 'utf8');
}

describe('Given the licences the app carries', () => {
  const carried = existsSync(LICENCES_DIR)
    ? readdirSync(LICENCES_DIR).map(file => readFileSync(join(LICENCES_DIR, file), 'utf8'))
    : [];
  const packages = [...readFileSync(STYLES_FILE, 'utf8').matchAll(/^@import '([^']+)';$/gm)].map(
    ([, name = '']) => name,
  );

  it('Then the stylesheet is made of some packages', () => {
    expect.assertions(1);

    expect(packages).toContain('tailwindcss');
  });

  it.each(packages)('Then the one of %s is there, word for word: its rules are in the stylesheet', name => {
    expect.assertions(1);

    expect(carried).toContain(licenceOf(name));
  });
});
