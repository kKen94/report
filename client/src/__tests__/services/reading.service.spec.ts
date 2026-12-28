import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CONSTANTS } from '@constants';
import { ReadingService } from '@services';

describe('Given which stories have been read', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('Then the browser remembers them, each once', () => {
    expect.assertions(2);
    localStorage.setItem(CONSTANTS.READ_STORAGE_KEY, '["film"]');
    const reading = TestBed.inject(ReadingService);

    reading.add('libro');
    reading.add('film');

    expect(reading.read()).toEqual(['film', 'libro']);
    expect(localStorage.getItem(CONSTANTS.READ_STORAGE_KEY)).toBe('["film","libro"]');
  });

  it('Then after many the oldest are forgotten', () => {
    expect.assertions(2);
    const { READ_KEPT } = CONSTANTS.NEWS;
    const reading = TestBed.inject(ReadingService);

    for (let index = 0; index <= READ_KEPT; index += 1) reading.add(String(index));

    expect(reading.read()).toHaveLength(READ_KEPT);
    expect(reading.read()[0]).toBe('1');
  });

  it('Then with a browser that refuses its storage they hold until the app closes', () => {
    expect.assertions(1);
    for (const method of ['getItem', 'setItem'] as const) {
      vi.spyOn(Storage.prototype, method).mockImplementation(() => {
        throw new DOMException('Refused', 'SecurityError');
      });
    }
    const reading = TestBed.inject(ReadingService);

    reading.add('film');

    expect(reading.read()).toEqual(['film']);
  });
});
