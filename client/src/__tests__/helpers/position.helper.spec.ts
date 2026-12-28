import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CONSTANTS } from '@constants';
import { positionFrom } from '@helpers';
import { FOUND, POSITION } from '../mocks/position.mock';
import { type AskedPosition, disableGeolocation, enableGeolocation, refusePosition } from '../support/geolocation';

describe('Given a device that is asked where it is', () => {
  let asked: AskedPosition;

  beforeEach(() => {
    vi.useFakeTimers();
    asked = enableGeolocation();
  });

  afterEach(() => {
    vi.useRealTimers();
    disableGeolocation();
  });

  it('Then it says the point and nothing else of it, in a while at most', async () => {
    expect.assertions(3);

    await expect(positionFrom(navigator.geolocation)).resolves.toEqual(POSITION);
    expect(asked.mock.calls[0]?.[2]).toEqual({ maximumAge: 60_000, timeout: 15_000 });
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each([
    ['the person refuses', 1, 'blocked'],
    ['it does not know', 2, 'not-found'],
    ['it takes too long', 3, 'not-found'],
  ] as const)('Then when %s it says so', async (_case, code, problem) => {
    expect.assertions(2);
    refusePosition(asked, code);

    await expect(positionFrom(navigator.geolocation)).resolves.toBe(problem);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('Then one that never answers has not found it, and what it says too late does not count', async () => {
    expect.assertions(1);
    let answerLate: PositionCallback | undefined;
    asked.mockImplementation(found => {
      answerLate = found;
    });

    const answer = positionFrom(navigator.geolocation);
    vi.advanceTimersByTime(CONSTANTS.POSITION.LIMIT_MS);
    answerLate?.(FOUND as GeolocationPosition);

    await expect(answer).resolves.toBe('not-found');
  });
});
