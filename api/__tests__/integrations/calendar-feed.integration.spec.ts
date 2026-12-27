import { describe, expect, it, vi } from 'vitest';
import { CalendarFeedIntegration } from '@integrations';

describe('Given the address of a calendar', () => {
  it('Then its file is read from there', async () => {
    expect.assertions(2);
    const asked = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('BEGIN:VCALENDAR'));

    await expect(
      new CalendarFeedIntegration().read('https://calendar.test/private-1/basic.ics', 'Calendar 1'),
    ).resolves.toBe('BEGIN:VCALENDAR');
    expect(asked.mock.calls[0]?.[0]).toEqual(new URL('https://calendar.test/private-1/basic.ics'));
  });

  it('Then when it does not answer, the error calls it by the name given', async () => {
    expect.assertions(1);
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('', { status: 404 }));

    await expect(
      new CalendarFeedIntegration().read('https://calendar.test/private-1/basic.ics', 'Calendar 1'),
    ).rejects.toThrow('Calendar 1 answered with an error (status 404)');
  });
});
