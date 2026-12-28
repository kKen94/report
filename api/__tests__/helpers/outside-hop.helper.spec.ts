import dns from 'node:dns/promises';
import { describe, expect, it, vi } from 'vitest';
import { mayGoOn } from '../../src/helpers/outside-hop.helper.ts';
import { UNKNOWN_NAME } from '../mocks/error.mock.ts';

/** Who knows the machines of a name, when it is asked for all of them. */
interface Names {
  lookup: (name: string, options: { all: true }) => Promise<{ address: string; family: number }[]>;
}

// The addresses written in numbers are found without asking anybody; the names are told here.
describe('Given an answer that sends the api elsewhere', () => {
  const site = new URL('https://cinema.example/feed');

  it.each([
    'https://cinema.example/feed/',
    'http://cinema.example:8080/feed',
    'https://203.0.113.7/feed',
    'https://172.32.0.1/feed',
    'https://100.128.0.1/feed',
    'https://[2001:db8::7]/feed',
  ])('Then it goes to %s: the same machine, or another one of the web', async to => {
    expect.assertions(1);

    await expect(mayGoOn(site, new URL(to))).resolves.toBe(true);
  });

  it.each([
    'http://203.0.113.7/feed',
    'http://192.168.1.50/relay/0?turn=off',
    'ftp://203.0.113.7/feed',
    'file:///etc/passwd',
  ])('Then it does not go to %s: another one is asked over HTTPS alone', async to => {
    expect.assertions(1);

    await expect(mayGoOn(site, new URL(to))).resolves.toBe(false);
  });

  it.each([
    'https://192.168.1.50/',
    'https://10.1.2.3/',
    'https://172.31.255.255/',
    'https://100.64.0.1/',
    'https://169.254.169.254/latest',
    'https://127.0.0.1/',
    'https://2130706433/',
    'https://0.0.0.0/',
    'https://[::1]/',
    'https://[::]/',
    'https://[fd00::5]/',
    'https://[fe80::1]/',
    'https://[::ffff:192.168.1.50]/',
    'https://localhost/',
  ])('Then it does not go to %s: it is of this machine, or of the network it is in', async to => {
    expect.assertions(1);

    await expect(mayGoOn(site, new URL(to))).resolves.toBe(false);
  });

  it.each([
    [['203.0.113.7', '2001:db8::7'], true],
    [['203.0.113.7', '192.168.1.50'], false],
    [['2001:db8::7', 'fd00::5'], false],
  ])('Then a name goes where all its machines are: with %j, %s', async (addresses, isGood) => {
    expect.assertions(2);
    const machines = addresses.map(address => ({ address, family: address.includes(':') ? 6 : 4 }));
    const names = vi.spyOn<Names, 'lookup'>(dns, 'lookup').mockResolvedValue(machines);

    await expect(mayGoOn(site, new URL('https://casa.example/feed'))).resolves.toBe(isGood);
    expect(names).toHaveBeenCalledExactlyOnceWith('casa.example', { all: true });
  });

  it('Then a name nobody knows is an error, and not a place to go', async () => {
    expect.assertions(1);
    vi.spyOn(dns, 'lookup').mockRejectedValue(UNKNOWN_NAME);

    await expect(mayGoOn(site, new URL('https://nessuno.example/'))).rejects.toBe(UNKNOWN_NAME);
  });
});
