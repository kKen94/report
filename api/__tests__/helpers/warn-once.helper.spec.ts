import { describe, expect, it, vi } from 'vitest';
import { logger, warnOnce } from '@helpers';

describe('Given something that is asked every minute and does not answer', () => {
  it('Then the log says each reason once, also the one that comes after another', () => {
    expect.assertions(2);
    const warn = vi.spyOn(logger, 'warn');
    const told = new Set<string>();

    // It starts again with another release: at first there is nobody, then somebody who speaks in another way.
    for (const reason of ['nobody answers', 'nobody answers', 'another shape', 'nobody answers', 'another shape']) {
      warnOnce(told, 'The services were not read', new Error(reason));
    }

    expect(warn.mock.calls).toEqual([
      ['The services were not read', { reason: 'nobody answers' }],
      ['The services were not read', { reason: 'another shape' }],
    ]);

    told.clear();
    warnOnce(told, 'The services were not read', new Error('nobody answers'));

    // It had answered in between: that it does not any more is news.
    expect(warn).toHaveBeenCalledTimes(3);
  });
});
