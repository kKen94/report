import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CONSTANTS } from '@constants';
import { ReadingService } from '@services';
import { writeFromAnotherTab } from '../support/other-tab';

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

  it('Then the ones read in another tab are read here too, and none of them is lost', () => {
    expect.assertions(3);
    const reading = TestBed.inject(ReadingService);
    reading.add('film');

    writeFromAnotherTab(CONSTANTS.READ_STORAGE_KEY, '["film","libro","mostra"]');

    expect(reading.read()).toEqual(['film', 'libro', 'mostra']);

    reading.add('concerto');

    expect(localStorage.getItem(CONSTANTS.READ_STORAGE_KEY)).toBe('["film","libro","mostra","concerto"]');

    writeFromAnotherTab(CONSTANTS.READ_STORAGE_KEY, null);

    expect(reading.read()).toEqual([]);
  });

  it('Then what another tab writes elsewhere changes nothing, and neither does anything once the app is closed', () => {
    expect.assertions(2);
    const reading = TestBed.inject(ReadingService);
    reading.add('film');

    writeFromAnotherTab(CONSTANTS.THEME_STORAGE_KEY, 'dark');

    expect(reading.read()).toEqual(['film']);

    TestBed.resetTestingModule();
    writeFromAnotherTab(CONSTANTS.READ_STORAGE_KEY, '["libro"]');

    expect(reading.read()).toEqual(['film']);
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
