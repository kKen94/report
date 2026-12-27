import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PAGE_FILE } from '../support/paths';

describe('Given the page that makes the app installable', () => {
  const text = readFileSync(PAGE_FILE, 'utf8');
  const page = new DOMParser().parseFromString(text, 'text/html');

  it('Then the browser asks for the manifest with the cookies of the login', () => {
    expect.assertions(2);
    const link = page.querySelector('link[rel="manifest"]');

    expect(link?.getAttribute('href')).toBe('manifest.webmanifest');
    // Without this a browser leaves the cookies out, even on the same site, and a login in front answers.
    expect(link?.getAttribute('crossorigin')).toBe('use-credentials');
  });

  it('Then it has the line where the image writes its release, with the one of a developer’s machine', () => {
    expect.assertions(2);

    // The Dockerfile looks for these very words.
    expect(text.split('<meta name="release" content="dev" />')).toHaveLength(2);
    expect(page.querySelectorAll('meta[name="release"]')).toHaveLength(1);
  });
});
