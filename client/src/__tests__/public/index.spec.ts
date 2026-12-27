import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/** index.html, the page every address of the app opens. */
const TEXT = readFileSync(resolve(import.meta.dirname, '../../index.html'), 'utf8');
const PAGE = new DOMParser().parseFromString(TEXT, 'text/html');

describe('Given the page that makes the app installable', () => {
  it('Then the browser asks for the manifest with the cookies of the login', () => {
    expect.assertions(2);
    const link = PAGE.querySelector('link[rel="manifest"]');

    expect(link?.getAttribute('href')).toBe('manifest.webmanifest');
    // Without this a browser leaves the cookies out, even on the same site, and a login in front answers.
    expect(link?.getAttribute('crossorigin')).toBe('use-credentials');
  });

  it('Then it has the line where the image writes its release, with the one of a developer’s machine', () => {
    expect.assertions(2);

    // The Dockerfile looks for these very words.
    expect(TEXT.split('<meta name="release" content="dev" />')).toHaveLength(2);
    expect(PAGE.querySelectorAll('meta[name="release"]')).toHaveLength(1);
  });
});
