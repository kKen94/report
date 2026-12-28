import dns from 'node:dns/promises';
import { BlockList } from 'node:net';
import { CONSTANTS } from '@constants';

/**
 * Says whether the api may go where an answer sends it: to the same machine, or to another one of the web, over HTTPS.
 *
 * Who answers is a stranger, or has become one, and the api is inside a home, where many devices obey whoever is on
 * their network. A name of the stranger's own that leads there has no certificate the device could show; the other ones
 * are looked up.
 *
 * @param from - the address that sends it there.
 * @param to - where it sends it.
 * @returns whether the api may go.
 * @throws Error when nobody knows that name.
 */
export async function mayGoOn(from: URL, to: URL): Promise<boolean> {
  if (to.hostname === from.hostname) return true;
  if (to.protocol !== 'https:') return false;
  const home = new BlockList();
  for (const { net, prefix, family } of CONSTANTS.OUTSIDE.NOT_ON_THE_WEB) home.addSubnet(net, prefix, family);
  const machines = await dns.lookup(to.hostname.replaceAll(/[[\]]/g, ''), { all: true });
  return !machines.some(({ address, family }) => home.check(address, family === 6 ? 'ipv6' : 'ipv4'));
}
