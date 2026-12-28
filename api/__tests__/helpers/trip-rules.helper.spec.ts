import { describe, expect, it } from 'vitest';
import { tripProblems } from '@helpers';
import { MONDAY } from '../mocks/day.mock.ts';
import { HUT, INN, TRIP_DRAFT } from '../mocks/trip.mock.ts';

describe('Given a trip to write', () => {
  it.each([
    ['everything told', {}],
    ['only its days', { note: null, stays: [] }],
    ['as many places to sleep as it can have', { stays: Array.from({ length: 30 }, () => INN) }],
    ['one day alone', { firstDay: MONDAY, lastDay: MONDAY, stays: [] }],
    ['the longest one', { firstDay: '2027-02-01', lastDay: '2027-08-02' }],
    ['one that has begun', { firstDay: '2026-12-28', lastDay: MONDAY, stays: [] }],
    ['a last day to cancel that has gone by', { stays: [{ ...INN, cancelBy: '2026-12-20' }] }],
    ['a last day to cancel that is the first one of the stay', { stays: [{ ...INN, cancelBy: INN.from }] }],
  ])('Then %s breaks no rule', (_case, changes) => {
    expect.assertions(1);

    expect(tripProblems({ ...TRIP_DRAFT, ...changes }, MONDAY)).toEqual([]);
  });

  it.each([
    [{ name: ' ' }, 'name', 'is blank'],
    [{ name: 'a'.repeat(101) }, 'name', 'has 101 characters: 100 is the most'],
    [{ note: '' }, 'note', 'is blank'],
    [{ note: 'a'.repeat(2_001) }, 'note', 'has 2001 characters: 2000 is the most'],
    [{ firstDay: 'sabato' }, 'firstDay', 'is "sabato": write a day that exists, as YYYY-MM-DD'],
    [{ lastDay: '2027-02-30' }, 'lastDay', 'is "2027-02-30": write a day that exists, as YYYY-MM-DD'],
    [{ lastDay: '2027-02-05', stays: [] }, 'lastDay', 'is 2027-02-05, before firstDay, which is 2027-02-06'],
    [
      { firstDay: '2026-12-28', lastDay: '2027-01-03', stays: [] },
      'lastDay',
      'is 2027-01-03, which has gone by: it cannot be before 2027-01-04',
    ],
    [
      { firstDay: '2027-02-01', lastDay: '2027-08-03' },
      'lastDay',
      'makes a trip of 184 days, and 183 is the most: check the year',
    ],
    [{ stays: Array.from({ length: 31 }, () => INN) }, 'stays', 'are 31: 30 is the most'],
  ])('Then %j has a problem, which says what to write', (changes, field, problem) => {
    expect.assertions(1);

    expect(tripProblems({ ...TRIP_DRAFT, ...changes }, MONDAY)).toEqual([
      { field, problem: expect.stringContaining(problem) as string },
    ]);
  });

  it.each([
    [{ name: '' }, 'name', 'is blank'],
    [{ name: 'a'.repeat(201) }, 'name', 'has 201 characters: 200 is the most'],
    [{ where: ' ' }, 'where', 'is blank'],
    [{ where: 'a'.repeat(301) }, 'where', 'has 301 characters: 300 is the most'],
    [{ note: '' }, 'note', 'is blank'],
    [{ note: 'a'.repeat(1_001) }, 'note', 'has 1001 characters: 1000 is the most'],
    [{ from: '9 febbraio' }, 'from', 'is "9 febbraio": write a day that exists, as YYYY-MM-DD'],
    [{ from: '2027-02-05' }, 'from', 'is 2027-02-05, out of the days of the trip'],
    [{ to: '2027-02-31' }, 'to', 'is "2027-02-31": write a day that exists, as YYYY-MM-DD'],
    [{ to: '2027-02-12' }, 'to', 'is 2027-02-12, out of the days of the trip'],
    [{ to: '2027-02-09' }, 'to', 'is 2027-02-09: it is the day they leave, after from, which is 2027-02-09'],
    [{ cancelBy: 'prima' }, 'cancelBy', 'is "prima": write a day that exists, as YYYY-MM-DD'],
    [{ cancelBy: '2027-02-10' }, 'cancelBy', 'is 2027-02-10, after the stay begins, on 2027-02-09'],
  ])('Then a stay with %j has a problem, which says which stay it is', (changes, field, problem) => {
    expect.assertions(1);

    expect(tripProblems({ ...TRIP_DRAFT, stays: [INN, { ...HUT, ...changes }] }, MONDAY)).toEqual([
      { field: `stays.1.${field}`, problem: expect.stringContaining(problem) as string },
    ]);
  });

  it('Then every problem is told at once, and a stay is not out of days that are not there', () => {
    expect.assertions(1);

    const trip = { ...TRIP_DRAFT, name: '', firstDay: '?', lastDay: '?', stays: [{ ...INN, name: '' }] };

    expect(tripProblems(trip, MONDAY).map(({ field }) => field)).toEqual([
      'name',
      'firstDay',
      'lastDay',
      'stays.0.name',
    ]);
  });
});
