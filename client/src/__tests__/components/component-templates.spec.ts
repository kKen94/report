/// <reference types="vite/client" />
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { type Type, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { describe, expect, it } from 'vitest';
import { CONSTANTS } from '@constants';
import { dayLineOf } from '../../app/helpers/day-line.helper';
import { atHourOf, sampleReport } from '../support/sample-report';

const NOON = atHourOf(12);

/** Every component of the app, found by its file name, so a new one is rendered here without being listed. */
const MODULES = import.meta.glob<Record<string, unknown>>('../../app/**/*.component.ts', { eager: true });

/** The required inputs of the components that have some. */
const INPUTS: Record<string, Record<string, unknown>> = {
  ChecklistComponent: { done: [false, true] },
  DayLineComponent: { line: dayLineOf(sampleReport(), NOON, 'Europe/Rome'), now: NOON, reading: 'Adesso 6°, nuvole' },
  DialComponent: { minutes: 720, slice: 25 },
  IconComponent: { name: 'sun' },
  LoadProblemComponent: { problem: 'offline' },
  SkyComponent: { sky: CONSTANTS.FIRST_SKY, condition: 'clear', now: NOON },
};

/**
 * Whether an export is a component: Angular compiles a component's metadata into `ɵcmp`.
 *
 * @param value - an export of a component file.
 * @returns whether it is a component class.
 */
function isComponent(value: unknown): value is Type<unknown> {
  return typeof value === 'function' && 'ɵcmp' in value;
}

const COMPONENTS = Object.entries(MODULES).flatMap(([file, exports]) =>
  Object.values(exports)
    .filter(isComponent)
    .map(component => [component.name, file, component] as const),
);

describe('Given every component of the app', () => {
  it('Then the search found them', () => {
    expect.assertions(1);

    expect(COMPONENTS.length).toBeGreaterThan(5);
  });

  it.each(COMPONENTS)(
    'Then the template of %s renders, with no unknown element or property',
    (name, _file, component) => {
      expect.assertions(1);
      TestBed.configureTestingModule({
        providers: [
          provideZonelessChangeDetection(),
          provideRouter([]),
          provideHttpClient(),
          provideHttpClientTesting(),
          provideServiceWorker('service-worker.js', { enabled: false }),
        ],
      });

      const fixture = TestBed.createComponent(component);
      for (const [input, value] of Object.entries(INPUTS[name] ?? {})) fixture.componentRef.setInput(input, value);
      // Drawn once, without waiting for the api: the pages that ask it for something say that they are loading.
      fixture.detectChanges();

      expect((fixture.nativeElement as HTMLElement).innerHTML).not.toBe('');
    },
  );
});
