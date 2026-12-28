import { type Server, type ServerResponse, createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CONSTANTS } from '@constants';
import { askOutside } from '@helpers';
import { NotFoundError, ServiceUnavailableError } from '@models';
import { ADDRESS_SECRET } from '../mocks/secret.mock.ts';

describe('Given a service outside', () => {
  let server: Server;
  let answer: (response: ServerResponse) => void;
  let headers: Record<string, unknown>;
  let url: URL;

  beforeEach(async () => {
    server = createServer((request, response) => {
      headers = request.headers;
      answer(response);
    });
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    url = new URL(`http://127.0.0.1:${(server.address() as AddressInfo).port}/${ADDRESS_SECRET}`);
  });

  afterEach(async () => {
    vi.useRealTimers();
    server.closeAllConnections();
    // Closing it again, when the spec has done it already, only says so.
    await new Promise(resolve => server.close(resolve));
  });

  /** Asks for the page, and gives the error it ends with. */
  const failure = async (): Promise<Error> => {
    try {
      await askOutside({ url, name: 'Calendar 1', accept: 'text/calendar' });
    } catch (error: unknown) {
      return error as Error;
    }
    throw new Error('It answered');
  };

  describe('When it answers', () => {
    it('Then its text is read whole, even a letter that comes in two pieces', async () => {
      expect.assertions(2);
      const euro = Buffer.from('€');
      answer = (response): void => {
        response.write(Buffer.concat([Buffer.from('10 '), euro.subarray(0, 1)]));
        setTimeout(() => response.end(euro.subarray(1)), 20);
      };

      await expect(askOutside({ url, name: 'Shop', accept: 'text/plain' })).resolves.toBe('10 €');
      expect(headers).toMatchObject({ accept: 'text/plain', 'user-agent': 'report/1.0' });
    });

    it.each([
      ['its type says', 'text/xml; charset=ISO-8859-1', '<a>perché</a>'],
      ['its type says, in quotes', 'text/xml;charset="iso-8859-1"', '<a>perché</a>'],
      ['the first line of an XML says', 'text/xml', "<?xml version='1.0' encoding='windows-1252'?><a>perché</a>"],
    ])('Then it is read as %s it is written', async (_case, type, text) => {
      expect.assertions(1);
      answer = (response): void =>
        void response.writeHead(200, { 'Content-Type': type }).end(Buffer.from(text, 'latin1'));

      await expect(askOutside({ url, name: 'Shop', accept: 'text/xml' })).resolves.toBe(text);
    });

    it.each([
      [
        'its type wins over the first line',
        'text/xml; charset=utf-8',
        '<?xml version="1.0" encoding="iso-8859-1"?><a>perché</a>',
      ],
      ['a name nobody knows says nothing', 'text/xml; charset=klingon', '<a>perché</a>'],
      [
        'an encoding named in the middle of a text is not its own',
        'text/plain',
        'perché <?xml encoding="iso-8859-1"?>',
      ],
    ])('Then otherwise it is in UTF-8: %s', async (_case, type, text) => {
      expect.assertions(1);
      answer = (response): void => void response.writeHead(200, { 'Content-Type': type }).end(text);

      await expect(askOutside({ url, name: 'Shop', accept: 'text/xml' })).resolves.toBe(text);
    });

    it('Then an empty answer is an empty text', async () => {
      expect.assertions(1);
      answer = (response): void => void response.writeHead(204).end();

      await expect(askOutside({ url, name: 'Shop', accept: 'text/plain' })).resolves.toBe('');
    });
  });

  describe('When it answers with an error, or does not answer', () => {
    it('Then the error says which service and why, and never the address', async () => {
      expect.assertions(3);
      answer = (response): void => void response.writeHead(404).end(`${ADDRESS_SECRET} not found`);

      const error = await failure();

      expect(error).toBeInstanceOf(ServiceUnavailableError);
      expect(error.message).toBe('Calendar 1 answered with an error (status 404)');
      expect(JSON.stringify([error, error.stack, error.cause])).not.toContain(ADDRESS_SECRET);
    });

    it.each([
      [400, NotFoundError, 'There is no such thing'],
      [404, ServiceUnavailableError, 'Shop answered with an error (status 404)'],
    ])('Then only the status that means "there is none" says so: %d', async (status, kind, message) => {
      expect.assertions(2);
      const missing = { status: 400, message: 'There is no such thing' };
      answer = (response): void => void response.writeHead(status).end();

      const asking = askOutside({ url, name: 'Shop', accept: 'text/plain', missing });

      await expect(asking).rejects.toBeInstanceOf(kind);
      await expect(asking).rejects.toThrow(message);
    });

    it('Then a machine that is not there is told by the system’s own word', async () => {
      expect.assertions(2);
      await new Promise(resolve => server.close(resolve));

      const error = await failure();

      expect(error).toBeInstanceOf(ServiceUnavailableError);
      expect(error.message).toBe('Calendar 1 does not answer (ECONNREFUSED)');
    });

    it('Then one that takes too long is left alone', async () => {
      expect.assertions(1);
      vi.spyOn(AbortSignal, 'timeout').mockReturnValue(AbortSignal.abort(new DOMException('Too long', 'TimeoutError')));
      answer = (response): void => void response.end('late');

      expect((await failure()).message).toBe('Calendar 1 does not answer (TimeoutError)');
    });

    it('Then one that never stops talking is cut', async () => {
      expect.assertions(1);
      const piece = Buffer.alloc(1_000_000, 'a');
      answer = (response): void => {
        response.on('error', () => undefined);
        const talk = (): void => {
          if (!response.destroyed) response.write(piece, () => setImmediate(talk));
        };
        talk();
      };

      expect((await failure()).message).toBe(`Calendar 1 answered with more than ${CONSTANTS.OUTSIDE.MAX_BYTES} bytes`);
    });
  });
});
