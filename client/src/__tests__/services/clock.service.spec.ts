import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CONSTANTS } from '@constants';
import { ClockService } from '@services';
import { atHourOf } from '../support/sample-report';

describe('Given the clock of the pages', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: atHourOf(10) + 20_000 });
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('Then it says when the minute it is began, and moves on by itself', () => {
    expect.assertions(3);
    const { now } = TestBed.inject(ClockService);

    expect(now()).toBe(atHourOf(10));

    vi.advanceTimersByTime(2 * CONSTANTS.CLOCK_MS);

    expect(now()).toBe(atHourOf(10));

    vi.advanceTimersByTime(CONSTANTS.CLOCK_MS);

    expect(now()).toBe(atHourOf(10) + CONSTANTS.MINUTE_MS);
  });

  it('Then an app that comes back into view after a while has the right time at once', () => {
    expect.assertions(1);
    const { now } = TestBed.inject(ClockService);

    // A phone stops the timers of an app it hides: the time goes on without them.
    vi.setSystemTime(atHourOf(14.5));
    document.dispatchEvent(new Event('visibilitychange'));

    expect(now()).toBe(atHourOf(14.5));
  });
});
